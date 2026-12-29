# Local installation

Use an isolated working directory, Node 24.24.0 and pnpm 11.25.0. The native demo was exercised on Windows x64 with PostgreSQL 17.12 and n8n 2.50.20. This pinned n8n line is for demo reproducibility. Review supported releases before deploying. Use short paths on Windows.

## Native Windows

1. Extract the repository. In PowerShell run the commands below from its root. The runtime lockfile lives inside this repository. The installation can take several minutes. The first database run generates .env if absent. Do not replace this file on later starts.

```powershell
pnpm install --frozen-lockfile
pnpm --dir runtime install --frozen-lockfile
pnpm run database
```

2. Leave the database running. After “Local PostgreSQL ready”, open a second terminal here. For a **new, dedicated instance only**, initialise and activate the five workflows with the commands below. Bootstrap protects existing workflow IDs. To upgrade, back up the cluster and encryption key, stop n8n, then run `node tools/bootstrap.mjs --upgrade`. It exports current workflows into .local before replacing these five definitions. Keep the original encryption key. It must run while the n8n service is stopped.

```powershell
pnpm run bootstrap
pnpm run adapter
```

3. In a third terminal run `pnpm start`. Wait for [readiness](http://127.0.0.1:5678/healthz/readiness). Open [the editor](http://127.0.0.1:5678) and create a local owner on first use. The optional assistant can be skipped. For a CLI-only demo the published production webhook works independently.
4. In another terminal run `pnpm test`. The suite generates new synthetic IDs and deliberately leaves an uncertain delivery for review. See [tests](TESTING.md). Subsequent starts only need database, adapter and start. Stop in reverse order with Ctrl+C.
5. To inspect manually, use a PostgreSQL client on 127.0.0.1 port 55439 and the generated .env values. Use the **lf** schema. Never expose this demo publicly.

## Docker Desktop alternative

Requires a functioning Linux container backend and Compose v2. With no native demo running, run `pnpm install --frozen-lockfile`, then `node tools/secrets.mjs` once in a fresh checkout. Run `docker compose config -q` and `docker compose up --build -d`. The prepare and import jobs are expected to exit successfully before n8n starts. Inspect `docker compose logs import n8n`. Run `pnpm test` from the host after startup. Use `docker compose stop` and `docker compose start db adapter n8n` to preserve edits. Preparation refuses existing workflow IDs. Use an independent fresh Compose project for an upgrade rehearsal.

Docker was unavailable during validation. See [deployment](DEPLOYMENT.md) for restrictions.
