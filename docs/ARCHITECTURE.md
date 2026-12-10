# Architecture

Study Buddy is a single Next.js app. Pages, server actions and API routes run in one deployment, and Postgres holds all state. An external cron calls one endpoint every minute, and that drives every reminder.

```
┌─────────────── Phone (PWA) ───────────────┐      ┌────────── Vercel · Next.js ──────────┐
│ App UI (Today, Plan, Alerts, Settings) ───┼─────▶│ Pages + server actions + auth API    │──┐
│ Service worker (push, buttons, offline) ──┼─────▶│ /api/tasks/action                    │  │
└───────────────────────▲───────────────────┘      │ /api/cron/dispatch  ◀── cron-job.org │  ├──▶ Supabase Postgres
                        │ Web Push                 │   reminder rules + composeMessage ───┼──┘
              Browser push service (FCM) ◀─────────┤                                      │──▶ Gemini / Groq / OpenRouter
                                                   └──────────────────────────────────────┘
```

## Modules

Code is organised by feature. `src/app` only composes features; features talk to each other through their exported functions; shared infrastructure lives in `src/lib`.

| Module                                    | Responsibility                                                                                                                                                                                                             |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `features/reminders/rules.ts`             | **Pure** timing rules: intervals (1–24 h), quiet hours (including ones that cross midnight), end of day, first and next reminder, snooze, levels, how intensity shifts the tone, the daily cap. No I/O; fully unit-tested. |
| `features/reminders/server/dispatcher.ts` | One cron run: end-of-day sweep, keep repeating tasks materialized, claim due tasks, group them per user, compose and deliver, advance each task's schedule.                                                                |
| `features/reminders/server/digests.ts`    | Once-a-day morning briefing and evening check-in at each user's chosen times.                                                                                                                                              |
| `features/coach`                          | Missed-task review: reasons, a suggested new slot (avoiding full days), splitting into 2–4 parts, pep talks.                                                                                                               |
| `features/goals`                          | Goal-to-plan: session dates up to the deadline, AI session titles with an even-split fallback, the goal list.                                                                                                              |
| `features/progress`                       | **Pure** streak, freeze, capacity and weekly-completion maths (unit-tested), plus the queries behind them.                                                                                                                 |
| `features/focus`                          | Focus timer. **Pure** phase and block-length maths (`timer.ts`), sessions, and the dispatcher step that closes blocks that ran out and sends "take a break" or "task done".                                                |
| `features/revision`                       | **Pure** 1-3-7-14 review schedule (`schedule.ts`) and the revision queue.                                                                                                                                                  |
| `features/quiz`                           | AI quiz: **pure** lenient parsing, validation and option shuffling (`parse.ts`), and generation. Off without an AI key.                                                                                                    |
| `features/reports`                        | Weekly report card: week stats, best subject, the persona message, stored cards.                                                                                                                                           |
| `features/quotes`                         | Motivational quotes. 160 original lines, plus **pure** no-repeat picking and cleaning of AI-written quotes (`pick.ts`). `chooseQuote` records each one in `shown_quotes`.                                                  |
| `features/tasks`                          | Task create, edit and delete; repeating tasks; quick actions (done, snooze, skip, reopen); queries for the screens.                                                                                                        |
| `features/messages`                       | Persona templates (3 personas × English/Hinglish × 14 kinds), the AI prompt and reply parser, and `composeMessage`, which tries AI providers and then falls back to templates.                                             |
| `features/notifications`                  | Push subscriptions, delivery to every device, removal of dead subscriptions, notification history.                                                                                                                         |
| `features/settings`                       | Per-user settings, first-run setup, rescheduling active tasks when timing settings change.                                                                                                                                 |
| `features/auth`                           | Better Auth (email and password, sign-up disabled, email allowlist, rate limiting in the database) and session helpers.                                                                                                    |
| `lib/ai`                                  | One OpenAI-compatible client for Gemini, Groq and OpenRouter.                                                                                                                                                              |
| `lib/push`                                | Web Push (VAPID) sending.                                                                                                                                                                                                  |
| `lib/security/action-token.ts`            | HMAC-signed tokens that authorise notification buttons.                                                                                                                                                                    |
| `lib/time`                                | Time-zone helpers: local dates and times ⇄ UTC instants.                                                                                                                                                                   |

## Data model

Times the user sees are stored as local values (`date` as `YYYY-MM-DD`, `start_time` as `HH:mm`). The instants the dispatcher works with (`next_reminder_at`, `day_ends_at`) are UTC `timestamptz`.

| Table                                                      | Purpose                                                                                                                                                |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `user`, `session`, `account`, `verification`, `rate_limit` | Owned by Better Auth                                                                                                                                   |
| `user_settings`                                            | Time zone, persona, intensity, language, default interval, quiet hours, daily cap, onboarding, briefing and check-in times and when each last went out |
| `subjects`                                                 | The user's subjects (a starter list plus their own)                                                                                                    |
| `recurrence_rules`                                         | Repeating-task templates; `materialized_until` tracks how far ahead rows exist                                                                         |
| `tasks`                                                    | One row per task per day, with its reminder state: `status`, `reminders_sent`, `reminder_level`, `next_reminder_at`, `day_ends_at`, `claimed_at`       |
| `goals`                                                    | A target with a deadline; its sessions are tasks with `goal_id` set                                                                                    |
| `focus_sessions`                                           | One focus block: start, end (null while running), planned and break minutes                                                                            |
| `revision_items`                                           | A topic to revise: when it was studied, review stage 0–4, next review date (null when finished)                                                        |
| `weekly_reports`                                           | One Sunday report card per user and week: the numbers and the message                                                                                  |
| `shown_quotes`                                             | Every quote a user has been sent (pool id or normalised AI text), so none repeats. Separate from notifications, so clearing alerts doesn't reset it.   |
| `push_subscriptions`                                       | One per device                                                                                                                                         |
| `notifications`                                            | Every message sent: kind, level, text, AI or template, devices reached, button pressed                                                                 |

Repeating tasks get real rows 14 days ahead, so every screen and the dispatcher work with plain task rows.

A missed task keeps its row. Reviewing it sets `miss_reason` and `resolved_at`; a reschedule or split creates new tasks that point back with `source_task_id`.

## Streaks and capacity

Computed on the fly from task counts per day (no extra tables):

- **Good day**: at least one task done and no task missed without a reason. It adds 1.
- **Paused day**: tasks planned, none done, but each one was "Can't today" or a miss explained in the review. It neither adds nor breaks.
- **Bad day**: nothing planned, or a task missed without a reason.
- **Freeze**: one bad day is forgiven if the streak is running and the last freeze was 7 or more days earlier.
- **Today** only adds to the streak once it's good; it never breaks it while still in progress.
- **Capacity**: the median number of tasks done per day over the last 14 days that had tasks (needs at least 3 such days). Plan warns when a day has capacity + 2 or more tasks.

## Focus, revision and report cards

- **Focus** time comes from `started_at` and `ended_at`, never a running counter, so it's right after the app was closed. Each block is capped at what's left of the task (minimum 5 minutes), so the task is marked done exactly when its planned time has been focused. A block that ran out is closed by whichever comes first: the Focus screen, a page load, or the dispatcher (which also sends the push). The dispatcher doesn't claim a task's reminder while its block or the break after it is running.
- **Revision** reviews are due 1, 3, 7 and 14 days after the study date. A late review keeps the original schedule but never sets the next one for today or earlier. Due topics are listed on Today and added as one line to the morning briefing.
- **Report cards** go out on Sunday at the check-in time (21:30 if check-ins are off) and replace that evening's check-in. Stats count the week up to Sunday; best subject is the one with the most done, ties going to the better completion rate.

## Motivational quotes

Every notification can carry a quote, chosen at delivery in `deliverNotification`:

- The AI is asked for one original line, with no author credited, in the same reply as the message, so it costs no extra request.
- Any attribution is stripped, and Devanagari or overlong lines are rejected.
- An AI line already in `shown_quotes` (or matching a pool line already sent) is replaced by an unseen pool line in the user's language. Template messages always use the pool.
- When every pool line has been used, the one shown longest ago comes back.
- The quote goes under the body in the push, and has its own column for the Alerts screen.

## A task's reminder lifecycle

```
upcoming ──start time──▶ reminding ──Done──────────▶ done
   │                      │  ▲  ├──Can't today───▶ skipped
   │                      │  │  └──day ends──────▶ missed
   │                      └──┘ no answer: repeat after the interval, level +1 (max 4)
   └──marked done early──────────────────────────▶ done
```

- **First reminder**: the start time (09:00 for untimed tasks). If that has already passed when the task is created, one interval from now.
- **Repeat**: `last sent + interval`, moved past quiet hours. No repeat goes past the end of the day.
- **End of day**: the start of quiet hours (or midnight without them). Unfinished tasks become `missed`.
- **Level to tone**: intensity 1–2 caps the tone, 4–5 makes it sharp one level sooner. Tone picks the message kind: `start` → `repeat` → `shout`. Two or more due tasks become one `grouped` message.
- **Daily cap**: once it's reached, repeats are skipped (but still rescheduled); each task's first reminder always goes out.

## Dispatcher guarantees

- **No double sends.** Due tasks are claimed with `UPDATE … WHERE id IN (SELECT … FOR UPDATE SKIP LOCKED)`. Claims older than 5 minutes are treated as abandoned and retried.
- **Failure isolation.** If one user's delivery fails, their claims are released for the next run, and other users aren't affected.
- **Time budget.** A run stops starting new users after 20 seconds, well inside cron-job.org's 30-second timeout.
- **Focus first.** Each run starts by closing focus blocks that ran out and notifying their owners, then sweeps, materialises and sends reminders, then digests.
- **Briefings once a day.** After reminders, each run checks every onboarded user with a device. A briefing or check-in is due once its local time has passed (within 3 hours), outside quiet hours. `last_briefing_on` / `last_checkin_on` is claimed with a conditional `UPDATE` before sending, so overlapping runs can't both send it. A check-in is skipped on a day with nothing planned. The Sunday report card is claimed the same way through `last_report_on`.
- **Idempotent buttons.** Done, Snooze and Can't today only change tasks in a state where the action makes sense.

## Security

- No sign-up route. Accounts are created by the deployment owner's CLI script, limited by `ALLOWED_EMAILS`, which is also checked at login.
- Login is rate-limited to 5 attempts per 15 minutes, with counters in Postgres so they hold across serverless instances.
- Every query is scoped by `user_id`. Server actions and route handlers re-check the session.
- The cron endpoint needs `Authorization: Bearer CRON_SECRET` (compared in constant time).
- Notification buttons carry an HMAC token bound to the user and task IDs, valid for 36 hours.
- The AI provider receives only task titles, subjects, skip counts, persona settings and the first name.
- Secrets live only in environment variables; `.env` is git-ignored.

## Rendering

The app uses Next.js 16 **Cache Components**. Every page's static shell (layout and bottom navigation) is prerendered, and the user-specific content streams in behind a `<Suspense>` boundary, because it reads the session. Mutations are server actions that call `refresh()` to re-render the current page.
