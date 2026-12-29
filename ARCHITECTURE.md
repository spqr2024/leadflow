# Workflow boundaries

![System diagram](portfolio/architecture.svg)

n8n owns intake, scoring expressions, scheduling, dispatch and recovery. Database functions in [001.sql](database/001.sql) use transactions to protect decisions across workers. The Node adapter translates provider requests and hosts test doubles. No business worker runs without n8n.

| State | Owner and invariant |
|---|---|
| Pending | The lead itself is the durable task. Contact, event, lead and audit are committed together. |
| Open | Concurrent readers can score a pending item. Only one qualified result commits under a row lock. The qualification workflow sends no name or email to scoring. |
| Claimed | SKIP LOCKED grants a unique job lease for three minutes. Updates require the current token. |
| Retry | Only failed jobs re-enter the queue. A stable task key identifies a deal or a sheet row. |
| Review | A missing Telegram receipt requires human reconciliation. |
| Contacted, won, lost | [Operator transition](database/002.sql) stops future reminders. A request already in flight may still complete. |

Score on the lower fee. Budget contributes 40 at $3,000 or 20 at $1,000. Add 30 for a start within 30 days, 20 for a known service and 10 for 50 or more comment characters. A starts at 70, B at 40. C is below 40. Assign architecture and interiors to their teams, consultations to the coordinator. Missing owners appear as Unassigned with a needs_owner audit entry.

Timers use timestamptz. Due times run from receipt, after 1, 4 or 24 hours. The 15-minute check queues one reminder per lead. After 18:00 Europe/Kyiv it inserts a single report for that local day with source, priority, overdue, duplicates and delivery transitions. A full day offline needs manual reconciliation.

The third migration limits each claim to six jobs for a three-minute lease. Each HTTP delivery has 18 seconds, including a 14.5-second adapter budget and a 4.5-second per-call timeout. The workflow uses separate HTTP channels so all three share receipt and retry semantics.

Ollama is optional. Set OLLAMA_MODEL before native setup and adapter startup to enable the qualification branch. For existing installations also set the ai entry in lf.settings to on. Run `node tools/ai.mjs --pending` with OLLAMA_MODEL set to a locally installed model. This utility passes only structured service, locale, timeline and budget to loopback. Free text cannot control tools. Only the summary can change. A timeout leaves the deterministic summary intact.
