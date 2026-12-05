# Resume Autopilot

Upload a resume once. Maintain a structured career record. Sync evidence-backed GitHub activity. Generate a strictly one-page PDF that follows the original template profile.

Product and engineering specs: `docs/`.

## Local setup

1. Copy `.env.example` to `.env` and set `AUTH_SECRET` (any long random string for development).
2. Start PostgreSQL:

```bash
docker compose up -d
```

3. Install and push the schema:

```bash
npm install
npx prisma db push
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000).

With `AUTH_DEV_MODE=true` (default in the example), you can sign in without GitHub OAuth. GitHub sync then uses **simulated** data and shows a development-mode banner. That is not a live GitHub integration.

To use real GitHub OAuth, create a GitHub OAuth app and set `AUTH_GITHUB_ID` and `AUTH_GITHUB_SECRET`. Callback URL: `http://localhost:3000/api/auth/callback/github`.

Optional AI extraction: `OPENAI_API_KEY`. Without it, inbox parsing uses heuristics.

## Tests

```bash
npm test
```
