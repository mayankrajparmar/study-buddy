# Security

## Reporting a vulnerability

Please don't open a public issue for security problems. Report them privately through GitHub's **Security → Report a vulnerability** on this repository. I'll reply within a few days.

## If you self-host

- Keep `.env` out of git. Only `.env.example` belongs in the repository.
- Turn on GitHub **secret scanning** and **push protection** for your fork.
- Use long random values for `BETTER_AUTH_SECRET` and `CRON_SECRET` (`openssl rand -base64 32`).
- Set a spending limit on your AI provider account, even on a free tier.
- Changing `BETTER_AUTH_SECRET` signs everyone out and invalidates pending notification buttons.
