# LeadFlow 1.1 acceptance report

Windows x64 · Node 24.24.0 · pnpm 11.25.0 · PostgreSQL 17.12 · n8n 2.50.20

## Reproducible checks

| Check | Observed outcome |
|---|---|
| Native installation | Frozen dependencies installed in a clean directory. Pinned n8n from a separate runtime installation. Five workflows active. |
| Migrations | Applied 001 through 003 twice on a fresh database. Reprovisioned the restricted login. Workflow role has no engine schema access or lf schema creation rights. |
| Upgrade | Default setup stopped on existing IDs. Explicit upgrade exported the current workflows, imported credentials, republished all five and retained existing lead records. |
| Intake | Invalid credentials, size, field mismatch and bad area returned errors. Five exact replays reused the original ID. A changed payload returned conflict. |
| Scoring | An 80 m² brief scored 90/A. Tested B fallback ownership, consultation C, Ukrainian locale and both area boundaries. |
| Mock channels | [20 plus five repeats](portfolio/suite.json) produced 20 primary receipts per simulator. One CRM job returned 503 twice, then succeeded. Other channels ran once. Lost Telegram receipt required manual review. |
| Failure policy | 429 delay, stale lease, configuration failure, manual review and exhausted retries passed. Sixty synthetic jobs were claimed in ten distinct batches of six with 180-second leases. |
| API contracts | Stubbed Sheets lookup after reorder, duplicate detection and append. Three slow CRM calls completed in about 6.3 seconds. A cancelled request stopped early. No provider account contacted. |
| Load | [100 leads](portfolio/load.json), five concurrent requests, 6.826 s intake, 206.908 s through last mock delivery. 300 deliveries with one attempt each. The test includes scheduler waits. |
| Restart | [Event 143](portfolio/evidence.json) persisted once in SQLite during downtime. Two Forma attempts, a second n8n restart, three confirmed channels and no extra lead after replay. |
| Recovery drill | Isolated database restored 129 events, reset and restored again. |
| Dashboard | Chromium via Edge and Playwright WebKit at 320, 360, 390, 430, 740, 768, 960, 1024, 1280 and 1440 px. Both the standalone bundle and multi-file demo were exercised. Local API required a session token. |
| Presentation | Ten slides checked at four widths. MP4 generated from browser capture, GIF preview and five editor captures included. |
| Optional AI | Allowlisted structured input and deterministic fallback tested. No model inference was measured. |

## Scope and diagnostics

A warning about the missing Python runner appeared in n8n. The five workflows use no Python nodes. Restart testing deliberately terminates the previous process, which produces an unclean-session notice. The local logs also recorded a workflow statistics key collision in n8n during the first run. After forced restarts n8n marked interrupted executions as crashed and skipped previously recorded schedule occurrences. No missing business receipts were found in the batch checks. Recheck engine telemetry and runner configuration before production use.

These checks describe a synthetic demonstration. They do not measure sales improvement, external service uptime or capacity under production traffic. [Current limitations](PROJECT_STATUS.md) · [Reproduction](TESTING.md)
