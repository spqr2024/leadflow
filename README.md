<div align="center">

# LeadFlow 1.1

![Version 1.1](https://img.shields.io/badge/version-1.1.0-184439) ![n8n](https://img.shields.io/badge/n8n-2.50.20-e35a44) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-345e80) ![Synthetic data](https://img.shields.io/badge/data-synthetic-516733)

**Lead routing and CRM automation with n8n**

[74-second walkthrough](portfolio/leadflow.mp4) · [Operator guide](docs/OPERATOR.md) · [Presentation](portfolio/index.html) · [Case study](portfolio/CASE.md) · [Evidence](portfolio/evidence.json) · [Acceptance report](FINAL_INTEGRATION_AUDIT.md) · [Install](INSTALLATION.md)

![LeadFlow interactive dashboard](portfolio/preview.gif)

</div>

An architecture practice needs an answer to three questions. What did the visitor request? Who should respond? What happens if a service goes offline?

LeadFlow accepts a priced brief, explains the priority and keeps a separate delivery record for each destination. The five workflows are editable in n8n. PostgreSQL coordinates concurrent workers. No paid account or AI model is required.

## Try the dashboard

Download the source, extract it and open **LeadFlow-Demo.html** or [dashboard/index.html](dashboard/index.html) in your browser. Click **Simulate outage**, submit a fictional enquiry and inspect the CRM attempts. Filter the pipeline, review a missing receipt and compare priorities. Reload to reset. No signup or API token is needed.

For persistent mock operations, run `pnpm run dashboard` after [local setup](INSTALLATION.md). The private browser link connects to n8n and PostgreSQL. A public static copy uses synthetic data only.

[Desktop view](portfolio/dashboard-1440.jpg) · [Mobile view](portfolio/dashboard-390.jpg) · [Original Forma handoff](portfolio/demo.webm) · [Portfolio packaging](docs/RELEASE.md)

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

A [separate load run](portfolio/load.json) submitted 100 unique briefs in groups of five. Intake took 6.826 seconds. All 300 mock deliveries completed within 206.908 seconds from the first request, with one attempt each. These are local measurements.

![Three delivery branches](portfolio/workflow-3.jpg)

[Contributing](CONTRIBUTING.md) · [License](LICENSE) · [Third-party notices](THIRD_PARTY.md) · [Changes](CHANGELOG.md)

[Architecture](ARCHITECTURE.md) · [Testing](TESTING.md) · [Security](SECURITY.md) · [Limits](PROJECT_STATUS.md) · [Operator guide](docs/OPERATOR.md)
