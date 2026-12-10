# Self-hosting Study Buddy

This guide deploys your own private Study Buddy on free tiers and gets reminders working on your phone. It takes about 30 minutes.

You'll need free accounts on:

- **GitHub**, to hold your copy of the code
- **Supabase**, for the Postgres database
- **Vercel**, to host the app
- **cron-job.org**, which wakes the reminder dispatcher every minute
- **Google AI Studio** or **Groq** (optional), for AI-written messages

You also need **Node.js 20.9+** on your computer, to run migrations and create your account.

---

## 1. Get the code

Fork the repository on GitHub (so Vercel can deploy it), then clone your fork:

```bash
git clone https://github.com/<your-username>/study-buddy.git
cd study-buddy
npm install
cp .env.example .env
```

You'll fill in `.env` over the next steps. Never commit it.

## 2. Create the database (Supabase)

1. Create a new Supabase project. Pick the region closest to you; for India that's Mumbai (`ap-south-1`).
2. Open **Connect** (or Project Settings → Database) and copy two connection strings:
   - **Transaction pooler** (port `6543`). The app uses this one. Put it in `.env` as `DATABASE_URL`.
   - **Session pooler** (port `5432`). Use this one only when running migrations.
3. Create the tables:

   ```bash
   DATABASE_URL="<session pooler string>" npm run db:migrate
   ```

4. Turn off Supabase's **Data API** (Project Settings → Data API, or Integrations → Data API: switch off **Enable Data API**). Supabase offers a public REST API over the `public` schema; Study Buddy connects to Postgres directly and never uses it.

   The migrations also enable Row-Level Security on every table and remove the API roles' access, so the data stays closed even if the Data API is on. The app isn't affected because it connects as the tables' owner. Don't point `DATABASE_URL` at another role.

> Supabase pauses free projects after a week without database activity. The dispatcher queries the database every minute, so an active deployment won't be paused.

## 3. Generate your secrets

```bash
openssl rand -base64 32        # → BETTER_AUTH_SECRET
openssl rand -base64 24        # → CRON_SECRET
npx web-push generate-vapid-keys
```

The last command prints two keys: the public key goes in `NEXT_PUBLIC_VAPID_PUBLIC_KEY` and the private key in `VAPID_PRIVATE_KEY`. Set `VAPID_SUBJECT=mailto:<your email>`.

Also set:

- `ALLOWED_EMAILS`: your email, plus anyone else who'll get an account on your copy, comma-separated
- `DEFAULT_TIMEZONE`: for example `Asia/Kolkata`

## 4. Create your account

There is no sign-up page. Accounts are created from the terminal, against the same database:

```bash
npm run user:create -- --email you@example.com --name "Your name"
```

It asks for a password (8+ characters). To add a friend later, put their email in `ALLOWED_EMAILS` and run the command again. Forgot a password? Run `npm run user:reset-password -- --email you@example.com`.

## 5. Deploy (Vercel)

1. On Vercel, choose **Add New → Project** and import your fork.
2. Add every variable from your `.env` under **Environment Variables**. Use the **transaction pooler** string for `DATABASE_URL`.
3. Deploy. When it's live, set `APP_URL` to the deployment URL (for example `https://study-buddy-you.vercel.app`, with no trailing slash) and redeploy.

> Keep **Fluid compute** turned on (Settings → Functions; it's the default for new projects). The app closes idle database connections before Vercel pauses an instance, which stops pages hanging on a dead connection.

> Vercel's built-in cron runs only once a day on the free Hobby plan, so Study Buddy uses cron-job.org instead (next step).

## 6. Start the reminder dispatcher (cron-job.org)

Create a cron job:

| Field          | Value                                      |
| -------------- | ------------------------------------------ |
| URL            | `https://<your-app>/api/cron/dispatch`     |
| Schedule       | Every minute                               |
| Request method | `GET` (or `POST`)                          |
| Headers        | `Authorization: Bearer <your CRON_SECRET>` |
| Timeout        | 30 seconds                                 |

Run it once from the dashboard. You should get a JSON summary like `{"claimed":0,"notificationsSent":0,...}`. A `401` means the header doesn't match `CRON_SECRET`.

## 7. Set up your phone (Android)

1. Open your app URL in **Chrome** and log in.
2. First-run setup asks you to **turn on notifications**. Allow them, then tap **Send a test**.
3. Install the app: tap **Install app**, or use Chrome's menu → _Add to Home screen_.
4. Pick your persona, language, default reminder interval and quiet hours, then tap **Start planning**.

Add a task a few minutes from now and wait for the reminder. Try the **Done / Snooze / Can't today** buttons on the notification.

**iPhone:** web push works only after the app is added to the Home Screen (Share → Add to Home Screen) and opened from there. iPhone support is best effort.

## 8. Optional: AI messages

Without a key, Study Buddy uses its built-in persona messages. With a free key, AI writes the repeat, shout and grouped reminders using the task, subject and how often you've skipped it. Start reminders always use templates, to save quota.

**1. Get a key**

| Provider      | Get a key                                                        | `.env`                                                                   |
| ------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Google Gemini | [aistudio.google.com/apikey](https://aistudio.google.com/apikey) | `AI_PROVIDER=gemini`, `AI_API_KEY=...`                                   |
| Groq          | [console.groq.com/keys](https://console.groq.com/keys)           | `AI_PROVIDER=groq`, `AI_API_KEY=...`                                     |
| OpenRouter    | [openrouter.ai/keys](https://openrouter.ai/keys)                 | `AI_PROVIDER=openrouter`, `AI_API_KEY=...`, `AI_MODEL=<a ":free" model>` |

Free limits are small and change often; check yours in the provider's console (for Gemini: AI Studio → Rate limits). Adding a second provider as a fallback (`AI_FALLBACK_PROVIDER`, `AI_FALLBACK_API_KEY`) keeps AI messages going when the first runs out. A good setup is Gemini first, Groq as the fallback.

**2. Test it on your computer**

```bash
npm run ai:test
```

This sends one sample reminder through each provider and prints the reply, or a plain-language reason it failed (bad key, unknown model, quota reached, timeout).

**3. Add the same values to Vercel** and redeploy. AI-written reminders show an **AI** badge in the Alerts tab.

Free tiers may use prompts to improve the provider's models, so Study Buddy sends only task titles, subjects, skip counts, persona settings and your first name. If AI fails for any reason, the built-in messages are used, so a reminder is never lost.

------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Google Gemini | [aistudio.google.com](https://aistudio.google.com) → Get API key | `AI_PROVIDER=gemini`, `AI_API_KEY=...` |
| Groq | [console.groq.com](https://console.groq.com) → API Keys | `AI_PROVIDER=groq`, `AI_API_KEY=...` |
| OpenRouter | [openrouter.ai](https://openrouter.ai) → Keys | `AI_PROVIDER=openrouter`, `AI_API_KEY=...`, `AI_MODEL=<a ":free" model>` |

You can add a second provider as a fallback with `AI_FALLBACK_PROVIDER`, `AI_FALLBACK_API_KEY` and `AI_FALLBACK_MODEL`. Free tiers have daily limits and may use prompts for training, so Study Buddy sends only task titles, subjects, skip counts, persona settings and your first name. Start reminders always use templates, to save quota.

Redeploy after changing environment variables.

---

## Running locally

```bash
# Postgres via Docker (or any local Postgres)
docker run -d --name study-db -e POSTGRES_PASSWORD=study -p 5432:5432 postgres:16
# .env: DATABASE_URL=postgres://postgres:study@localhost:5432/postgres
npm run db:migrate
npm run user:create -- --email you@example.com --name "You"
npm run dev
```

Push notifications work on `http://localhost` in Chrome (it counts as a secure origin). Trigger the dispatcher by hand:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/dispatch
```

## Updating

Pull the latest code (or merge the new release into your fork), then apply any new migrations **before** the new version goes live, using the session pooler string:

```bash
git pull
npm install
npm run db:migrate
```

Vercel redeploys on push. Migrations only add tables and columns, so the old version keeps working while you update.

## Troubleshooting

| Problem                                                                   | Fix                                                                                                                                                                                                      |
| ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The app won't start and lists environment errors                          | A variable is missing or invalid. The message names each one. Compare with `.env.example`.                                                                                                               |
| No notifications arrive                                                   | Check the cron job's history on cron-job.org (it should return `200`), and that **Settings → Send a test** works. On Android, check that Chrome's notifications aren't blocked for the site.             |
| Pages stay on the grey loading screen, or the logs show `CONNECT_TIMEOUT` | Update to the latest version (it fixes this), check Fluid compute is on, and use the transaction pooler (port 6543) string for `DATABASE_URL`.                                                           |
| Login says "log in from the app's main address"                           | You opened a deployment-specific URL (like `study-buddy-abc123-you.vercel.app`). Open the URL in `APP_URL`, or update `APP_URL` to the address you use and redeploy.                                     |
| Login says "the server hit a problem"                                     | Open Vercel → **Logs** and try again. The error names the missing or invalid variable. Fix it in Settings → Environment Variables and redeploy.                                                          |
| "Too many attempts" at login                                              | Login is limited to 5 tries per 15 minutes. Wait, or reset the password from the terminal.                                                                                                               |
| Supabase emails "Table publicly accessible" / `rls_disabled_in_public`    | Run `npm run db:migrate` (migration `0003` locks the tables down), and turn off the Data API as in step 2. The warning clears on Supabase's next check.                                                  |
| Migrations hang or fail on Supabase                                       | Use the **session pooler** (port 5432) string for `db:migrate`, not the transaction pooler.                                                                                                              |
| No morning briefing or evening check-in                                   | Check they're on in **Settings** and outside quiet hours. A briefing that can't go out within 3 hours of its time is skipped for the day; a check-in is skipped on a day with nothing planned.           |
| Pages fail with `column … does not exist` after updating                  | Run `npm run db:migrate` against your database (see **Updating**).                                                                                                                                       |
| AI messages never appear                                                  | AI is used for repeat, shout and grouped reminders, briefings, check-ins, pep talks, splits and goal plans. Check the server logs for `[messages]` warnings: a bad key or model falls back to templates. |
