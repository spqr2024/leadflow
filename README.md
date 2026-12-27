<div align="center">

# LeadFlow

**Lead routing and CRM automation with n8n**

[75-second walkthrough](portfolio/demo.webm) · [Presentation](portfolio/index.html) · [Case study](portfolio/CASE.md) · [Evidence](portfolio/evidence.json) · [Install](INSTALLATION.md)

![LeadFlow overview](portfolio/cover.jpg)

</div>

An architecture practice needs an answer to three questions. What did the visitor request? Who should respond? What happens if a service goes offline?

LeadFlow accepts a priced brief, explains the priority and keeps a separate delivery record for each destination. The five workflows are editable in n8n. PostgreSQL coordinates concurrent workers. No paid account or AI model is required.

## A brief worth $3,000

A visitor selects 80 m², an extended interior package and a start within 30 days. The minimum fee contributes 40 points, urgency adds 30 and the service adds 20. The interior manager gets an A priority and a one-hour response window.

![Scoring](portfolio/score.jpg)

| Workflow | Responsibility | Canvas |
|---|---|---|
| [01 Intake](workflows/01-Lead-Intake.json) | Validate, save, detect replays | [Open](portfolio/workflow-1.jpg) |
| [02 Qualification](workflows/02-Lead-Qualification.json) | Explain points and assign a manager | [Open](portfolio/workflow-2.jpg) |
| [03 Delivery](workflows/03-Lead-Delivery.json) | Dispatch each channel independently | [Open](portfolio/workflow-3.jpg) |
| [04 Follow-up](workflows/04-Follow-up-and-Reporting.json) | Remind the team and report at 18:00 Kyiv time | [Open](portfolio/workflow-4.jpg) |
| [05 Recovery](workflows/05-Error-Recovery.json) | Reclaim work and flag uncertain outcomes | [Open](portfolio/workflow-5.jpg) |

## Run a private demo

Use [Windows setup](INSTALLATION.md) for the tested native path. A Docker Compose configuration is included but has not been run. The [sample inputs](examples/events.json) work without Forma. To see a real intake, connect the [local Forma server](docs/FORMA_INTEGRATION.md). The [public site](https://spqr2024.github.io/forma-studio/en/estimate/) demonstrates routing entirely in the browser.

```text
Forma / test generator → n8n webhook → PostgreSQL → Qualification
                                   ↓
                   CRM     ·     Sheets     ·     Telegram
                   ↳ retries per channel     ↳ internal reminders
```

## Tested with synthetic enquiries

Twenty new events and five repeats produced twenty primary receipts per simulator. Two CRM failures resulted in three CRM attempts and one request to each other channel. An uncertain Telegram response stopped for review. No live delivery or measured business outcome is claimed.

![Recovery](portfolio/recovery.jpg)

[Architecture](ARCHITECTURE.md) · [Testing](TESTING.md) · [Security](SECURITY.md) · [Limits](PROJECT_STATUS.md) · [Operator guide in Russian](docs/OPERATOR_GUIDE_RU.md)
