# Reproduction

Use [installation](INSTALLATION.md). All integration tests require isolated mock mode. Never use real accounts or data. Node 24.24.0, pnpm 11.25.0 and Windows x64 were used.

| Command | Precondition | Check |
|---|---|---|
| node tests/export.mjs | Clean checkout | Five JSONs, named connections and notes |
| pnpm test | Database, mock adapter and n8n running | AI fallback, stubbed provider request shapes, SQL policies, webhook status codes, 20 plus 5, scoring, two CRM outages, one uncertain Telegram outcome and a time-shifted report |
| node tests/deck.mjs | Edge or BROWSER_CHANNEL=chromium with Playwright Chromium installed | 10 slides at four viewport widths |
| node tests/restore.mjs | Demo backup available, leadflow_restore_test does not exist | Restores, resets and restores a disposable database |
| node tests/probe.mjs | Native database | Inspect activation and status counts |

## 1.1 acceptance

Run `pnpm exec playwright install webkit` on Windows with Edge present. On Linux install Chromium and WebKit with Playwright and set BROWSER_CHANNEL to chromium.

| Command | Coverage |
|---|---|
| pnpm run test:ui | Ten viewport widths per browser, operator actions and local mock API. Stop the dashboard server first. |
| node tools/bundle.mjs | Build .local/LeadFlow-Demo.html with embedded assets and font notice |
| node tests/dashboard.mjs --offline --bundle | Test the standalone build without a backend |
| node tests/role.mjs | Provision and check the local workflow role in a dedicated cluster |
| node tests/leases.mjs | Attempt a batch of 60 and check ten claims of six with a three-minute lease in a rolled-back transaction |
| pnpm run test:load | Submit 100 unique synthetic requests to n8n with five concurrent POSTs. Check 300 primary deliveries and their attempt counts. Allow ten minutes. |

Test only against an isolated mock environment. The load test leaves its data in the demo. The stubbed CRM test takes over six seconds and checks cancellation separately.

## Integration restart

Build Forma separately with a frozen install and pnpm build. Keep PostgreSQL and the adapter running, stop n8n and set FORMA_PATH to the absolute Forma checkout. Use default ports 5678 and 3279. Run pnpm run stack. The test starts its own servers, terminates them and checks one SQLite row and three receipts across both restarts. It never stops a pre-existing n8n instance. A clean local run can take several minutes.

## Reimport and assets

Stop n8n first. Set LF_REIMPORT=yes in a separate shell. Bootstrap and start in that shell to use the secondary engine_check schema against the same business database. Repeat the tests. Do not run two schedulers against the demo concurrently.

With n8n running and FORMA_PATH set, node tests/video.mjs records the local server and data-driven slides. node tools/evidence.mjs rebuilds the JSON after the stack and suite tests. The saved deck contains an embedded snapshot for offline viewing. The editor capture helper uses an optional private Playwright storage state in .local/editor.json. Keep it outside source control. The packaged screenshots need no credentials.

[Observed results](FINAL_INTEGRATION_AUDIT.md)
