## Cursor Cloud specific instructions

BidFox is a lead-generation platform for Telegram ad placement. Frontend (React + Vite), backend (Express), and Telegram bot in one repo.

### Running the dev environment

```bash
npm run dev    # Vite dev server (frontend) on http://localhost:5173 (or next free port)
npm run api    # Express API server on port 3003 (also starts the Telegram bot unless RUN_BOT=false)
```

Both must run simultaneously. The Vite config proxies `/bidfox-api` to `http://127.0.0.1:3003`.

### Key gotchas

- Set `RUN_BOT=false` in `.env` to skip Telegram bot startup when no valid `TELEGRAM_BOT_TOKEN` is available. The API server works fine without the bot.
- Frontend is served under `/bidfox/` base path (set in `vite.config.js`).
- Data is stored in `server/data.json` (JSON file, no external DB needed).
- The admin panel is at `/admin` on the API server (port 3003). Login credentials come from `ADMIN_USERNAME` / `ADMIN_PASSWORD` env vars.
- No lint or test scripts are configured. Use `npm run build` to verify the Vite build.
- See `.env.example` for all available environment variables.

### Build

```bash
npm run build   # vite build → dist/
```
