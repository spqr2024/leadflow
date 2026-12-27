# Final integration audit

27 December 2026 · Forma Studio 1.1 (9074a68) and LeadFlow 1.0.0 · Windows x64 · Node 24.24.0 / pnpm 11.25.0 · PostgreSQL 17.12 / self-hosted n8n 2.50.20

## Ten integration checks

| Requirement | Status | Component | Verification | Observed | Limits |
|---|---|---|---|---|---|
| 01 Interior 80 m² Extended, short comment, urgent | PASS | Forma, SQLite, webhook, workflows 01–03 | tests/stack.mjs and tests/video.mjs | $3,000–3,450, 90/A, three receipts. Recorded event 44 | Simulated providers |
| 02 Five replays | PASS | Intake | tests/suite.mjs, same UUID | Same ID on all five, one primary request per provider | Local |
| 03 Same email, separate enquiries | PASS | contacts, leads, CRM | Different IDs, email case variation | One contact, two distinct deal references | CRM simulator |
| 04 Offline n8n | PASS | SQLite outbox | Stop receiver, submit twice, restart | 201 and 200, one saved row, second delivery attempt succeeded | Loopback |
| 05 Two CRM outages | PASS | Delivery, Recovery | Inject HTTP 503 twice | Attempts 3/1/1 across CRM, Sheets, Telegram | Retry clock advanced in SQL |
| 06 Unavailable model | PASS | Optional summary helper | tests/ai.mjs, suite without model | Deterministic fallback and 90/A | No installed Ollama model used |
| 07 Server interruptions | PASS | Lease recovery | tests/stack.mjs, Forma recovery test, policies and lost Telegram receipt | Forma restarted with pending work, n8n restarted after acceptance, three receipts for event 40. Unknown Telegram result held for review | Separate process and expired-lease checks, no hardware power loss |
| 08 Twenty new plus five repeats | PASS | Published local n8n workflows | tests/suite.mjs against both imports | 20 primary deliveries per simulator and five replays | Synthetic data |
| 09 Changed event | PASS | Event checksum | Same key with different minimum | 409, original value stayed 3000 | Valid changed body |
| 10 Boundaries, language, reminders, daily rollup | PASS | Qualification, follow-up | suite and policies | 19/1001/fraction rejected. 20/1000 accepted. Ukrainian consultation C. One reminder, contacted excluded. One Kyiv report on repeat | Report fixture uses a simulated date in a rolled-back transaction |

## Release checks

| Requirement | Status | Component | Verification | Observed | Limits |
|---|---|---|---|---|---|
| Existing Forma and safe migration | PASS | SQLite migration, durable history, lease | 9 Node tests, legacy row and child process interruption | Original ID and attempts preserved, stale response ignored | Remote libSQL stub only |
| Site quality | PASS | Full Node and static releases | Chromium and WebKit matrix, Lighthouse, navigation and presentation | 24 routes, 11 widths, home medians 97/100/100 and 95/100/100 | Physical device review separate |
| GitHub | PASS | [CI](https://github.com/spqr2024/forma-studio/actions/runs/52116303339), [Pages](https://github.com/spqr2024/forma-studio/actions/runs/52116303330) | Hosted jobs and public browser test | Both jobs succeeded. Public preview emits no form POST | Public preview is a simulation |
| Clean n8n import | PASS | Five exports and two engine schemas | CLI import, activation and actual webhook | All active, second import event 43 reached all channels | Same local PostgreSQL host, separate metadata schemas |
| Recovery controls | PASS | tests/policies.mjs | 429, owner fallback, authorization, expired lease and manual replay | Retry delay honoured, manual review guard, B deadline, fourth failure held | Lab clock |
| Backup | PASS | tools/snapshot.mjs and tests/restore.mjs | Separate disposable database | 29 events restored, demo reset, 29 restored again | Business data snapshot only |
| Live providers | PARTIAL | HubSpot, Sheets, Telegram HTTP adapter | tests/live.mjs | Outgoing request shapes, timeout and 429 verified using stubs | Real accounts NOT TESTED. Shared n8n HTTP node, not three native vendor nodes |
| Actual AI inference | NOT TESTED | Local Ollama | Fallback and stub only | No external data transfer | Optional |
| Containers | BLOCKED | Compose | YAML parse only | Docker and WSL not installed. Native services worked | Container DNS, startup, volumes and image pulls unverified |
| Physical phones | NOT TESTED | Forma | Emulation and manual checklist | No hardware claim | iOS and Android hardware required |
| Visual materials | PASS | portfolio | Actual editor captures and integration video | 5 canvases, 10 slides, 75.36-second recording | Recovery segment based on saved audit records |
| LeadFlow publication | NOT TESTED | Independent Git repository | Local only | No external repository or messages | Outside authorised publication scope |

The release is a local engineering demonstration. Run the documented deployment review before using real contacts. Test results come from the local installation unless explicitly marked hosted.
