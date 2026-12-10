# Study Buddy

**The study planner that won't let you skip.**

Plan your study tasks, and when you don't do them, Study Buddy follows up with push notifications that get firmer each time, in the voice of **Mummy**, a **Strict Coach** or a **Calm Friend**, in English or Hinglish.

> "Sharma ji ke bete ne DSA khatam bhi kar liya. Aur tumhara Solve 3 graph problems?"

It's an installable web app (PWA) for Android and desktop. It's self-hosted and open source, and it runs entirely on free tiers.

<p>
  <img src="docs/screenshots/today.png" width="240" alt="Today screen with a done task and a missed task" />
  <img src="docs/screenshots/plan.png" width="240" alt="Plan screen with a week strip" />
  <img src="docs/screenshots/alerts.png" width="240" alt="Alerts screen showing escalating reminders" />
</p>

## Features

- **Plan your days.** Add study tasks with a time, duration and subject. Tasks can repeat daily, on chosen weekdays or weekly. Plan tomorrow tonight, and copy today's unfinished tasks over in one tap.
- **Reminders that don't give up.** Each task reminds you at its start time, then again at the interval you choose (1, 2, 3, 4 or 8 hours, or custom; never more than once an hour) until you mark it done.
- **Escalation with personality.** Each repeat goes up a level: gentle, then firm, sharper, then a full shout. An intensity setting from 1 to 5 decides how dramatic it gets.
- **Answer from the notification.** Tap **Done**, **Snooze 1 h** or **Can't today** without opening the app.
- **A coach, not just an alarm.** When tasks slip, it asks why (no time, too hard, forgot, didn't feel like it) and helps you fix it: a better slot, a split into smaller parts, a pep talk, or dropping it.
- **Goals become plans.** Give it a target and a deadline ("Finish DBMS unit 3 by the 14th") and it lays out daily sessions you can edit before saving.
- **Streaks and progress.** A streak with one free pass a week ("Can't today" never breaks it), completion by week, what you miss most, and how many tasks you really finish in a day, so Plan can warn you when a day is overloaded.
- **Morning briefing and evening check-in** at times you choose: today's plan, then how the day went.
- **A motivational quote with every notification**, never the same one twice. The AI writes an original line, or one comes from 160 built-in quotes in English and Hinglish. It can be turned off in Settings.
- **Focus timer.** 25 + 5 or 50 + 10 blocks on any of today's tasks. It runs from timestamps, so closing the app doesn't stop it, and a notification tells you when to take a break. Reminders for that task pause while you focus, and the task is marked done when its planned time has been focused.
- **Spaced revision.** Tap **Revise later** on a finished task (or add any topic) and it comes back 1, 3, 7 and 14 days later. Due topics show on Today and in the morning briefing.
- **Quiz me.** 3–5 AI multiple-choice questions on a topic, from its title and notes. Needs an AI key; hidden without one.
- **Weekly report card** every Sunday evening, in your persona's voice: done, missed, best subject, focus time, topics revised and streak. Past cards are kept under Progress → Report cards.
- **Respects your time.** Quiet hours, an optional daily limit, and an end of day: unfinished tasks are marked missed when your quiet hours start.
- **AI optional.** Messages come from built-in English and Hinglish templates. Add a free Gemini or Groq key and the AI writes context-aware ones instead, falling back to the templates if it fails.
- **Clean up any time.** Every task and goal has a delete button. Plan goes back 8 weeks so you can clear old days, one task or a whole day at a time. Alerts history can be cleared, and **Settings → Start fresh** wipes all tasks, goals, revision topics, report cards and alerts after you've tried the app out.
- **Private by design.** You run your own copy. There's no sign-up page; you create the accounts.
- **Dark and light themes**, based on The Programmer Bro design system.

## How it works

```
cron-job.org ──every minute──▶ /api/cron/dispatch ──▶ Postgres (due tasks)
                                       │
                                       ├─▶ AI provider or templates (message)
                                       └─▶ Web Push ──▶ your phone's service worker
                                                         └─ Done / Snooze / Can't today ──▶ /api/tasks/action
```

The full design is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Tech stack

| Layer     | Choice                                                                     |
| --------- | -------------------------------------------------------------------------- |
| App       | Next.js 16 (App Router, Cache Components), React 19, TypeScript            |
| UI        | Tailwind CSS v4, Radix primitives (shadcn/ui style), Lucide icons          |
| Data      | Postgres (Supabase free tier) with Drizzle ORM                             |
| Auth      | Better Auth, email and password, sign-up disabled                          |
| Push      | Web Push (VAPID) with the `web-push` library                               |
| Scheduler | cron-job.org (free, every minute)                                          |
| AI        | Gemini, Groq or OpenRouter free tiers through one OpenAI-compatible client |
| Tests     | Vitest                                                                     |

## Run your own

Everything runs on free tiers: Vercel Hobby, Supabase Free, cron-job.org and a free AI key. Setup takes about 30 minutes.

**→ [Self-hosting guide](docs/SELF_HOSTING.md)**

The short version:

```bash
git clone https://github.com/mayankrajparmar/study-buddy.git
cd study-buddy
npm install
cp .env.example .env          # fill it in (the guide explains each value)
npm run db:migrate            # create the tables
npm run user:create -- --email you@example.com --name "Your name"
npm run dev                   # http://localhost:3000
```

## Scripts

| Command                              | What it does                                            |
| ------------------------------------ | ------------------------------------------------------- |
| `npm run dev`                        | Start the development server                            |
| `npm run build` / `npm start`        | Production build and server                             |
| `npm test`                           | Unit tests (reminder rules, streaks, plans, messages)   |
| `npm run lint` / `npm run typecheck` | ESLint and TypeScript checks                            |
| `npm run db:migrate`                 | Apply database migrations                               |
| `npm run db:generate`                | Create a migration after changing the schema            |
| `npm run user:create`                | Create an account (the only way to add one)             |
| `npm run user:reset-password`        | Set a new password and sign out that account's sessions |
| `npm run user:list`                  | List accounts                                           |

## Project structure

```text
src/
├─ app/                 # routes only: thin pages that compose features
├─ features/
│  ├─ auth/             # Better Auth config, session helpers, login form
│  ├─ tasks/            # task service, recurrence, queries, task UI
│  ├─ reminders/        # pure timing rules (tested), the dispatcher, briefings
│  ├─ coach/            # missed-task review: reasons, reschedule, split, pep talk
│  ├─ goals/            # goal-to-plan: session dates, AI titles, goal list
│  ├─ progress/         # streaks, capacity, weekly completion (pure + queries)
│  ├─ focus/            # focus timer: timing maths (pure), sessions, end-of-block pushes
│  ├─ revision/         # 1-3-7-14 review schedule (pure) and the revision queue
│  ├─ quiz/             # AI quiz: lenient parsing and shuffling (pure), generation
│  ├─ reports/          # weekly report card: stats, best subject, stored cards
│  ├─ quotes/           # motivational quotes: pool, no-repeat picking (pure), tracking
│  ├─ messages/         # persona templates, AI prompt, composeMessage
│  ├─ notifications/    # push subscriptions, delivery, history
│  └─ settings/         # settings, first-run setup
├─ lib/                 # db, env, ai providers, web push, time, security
└─ components/          # UI primitives, layout, theme, PWA helpers
```

## Roadmap

- [x] **P1, MVP:** tasks, plans, escalating reminders, personas, PWA, self-hosting
- [x] **P2, smart coach:** asking why a task was missed, reschedule or split it, goal-to-plan, streaks, progress dashboard, morning briefing and evening check-in
- [x] **P3, study tools:** focus timer, spaced revision reminders, quizzes, weekly report card

## License

[MIT](LICENSE) © Mayank Raj Parmar
