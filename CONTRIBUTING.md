# Contributing

Thanks for helping. Issues and pull requests are welcome.

## Setup

Follow [Running locally](docs/SELF_HOSTING.md#running-locally) in the self-hosting guide.

## Before you open a pull request

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

CI runs the same checks.

## Conventions

- **Feature modules.** Code lives in `src/features/<feature>`. Routes in `src/app` stay thin. Shared infrastructure goes in `src/lib`.
- **Pure logic stays pure.** Timing and recurrence rules take `now` as an argument and have unit tests. Keep it that way.
- **Server-only code** imports `server-only`. Server actions re-check the session.
- **Schema changes.** Edit `src/lib/db/schema`, then run `npm run db:generate` and commit the migration.
- **UI.** Use the theme tokens (`bg-surface`, `text-fg-muted`, `bg-amber`…) from `globals.css`, not raw colours. Keep amber for the one next action. Status colours always come with a word and an icon.
- **Messages.** New template lines go in `src/features/messages/templates`. Hinglish is written in Roman script. Criticise the skipped task, never the person.
- **Copy.** Sentence case, no emoji in the interface.
