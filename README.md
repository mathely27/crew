# Crew

A multi-agent workspace powered by local Ollama models (`qwen3:latest` and `qwen2.5-coder:7b`). Three of six specialized agents collaborate sequentially to draft, review, and complete tasks.

## Setup

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:4317` in your browser.

## Scripts

- `npm run dev` — Start the server in watch mode
- `npm start` — Start the server
- `npm test` — Run unit tests

## Judge walkthrough

Use Node 22.16+ and npm ci. Run npm start and open http://127.0.0.1:4317/workspace?demo=1 for a key-free live demo. Use fictional data only. The sample expenses total $62.50. Expand the names in the answer to see each handoff. Repeat and click Skip during any step to replace a worker, or Stop task to cancel. Open Agents for permissions and scores.

In Security lab click Impersonation, Fake reviews and Bad work in sequence, closing each report. Each test starts with a fresh attacker. See SUBMISSION.md for outcomes. Run npm test for automated checks.

For general local tasks install Ollama, pull qwen3:latest and qwen2.5-coder:7b and start Ollama. Enter the normal workspace. Local state is shared in memory, so use only on a trusted computer.

Vercel uses npm run build, dist and /api/index. Keep the project root at the repository root. Hosted sessions default to the expense demo. Optional general AI requires a server-only CREW_AI_KEY and optional CREW_AI_MODEL and redeployment. Use access controls before enabling paid inference. Never commit credentials.
