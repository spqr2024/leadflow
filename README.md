<div align="center">

# LeadFlow 1.1

![Version 1.1](https://img.shields.io/badge/version-1.1.0-184439) ![n8n](https://img.shields.io/badge/n8n-2.50.20-e35a44) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-345e80) ![Synthetic data](https://img.shields.io/badge/data-synthetic-516733)

**From a design enquiry to a qualified lead, even during a CRM outage.**

[**Open interactive demo ↗**](https://spqr2024.github.io/leadflow/) · [Watch the 74-second tour](https://github.com/spqr2024/leadflow/releases/download/v1.1.0/LeadFlow-1.1.mp4) · [Download offline demo](https://github.com/spqr2024/leadflow/releases/download/v1.1.0/LeadFlow-Demo.html)

[![LeadFlow dashboard handling a CRM outage](portfolio/preview.gif)](https://spqr2024.github.io/leadflow/)

</div>

A design studio receives a priced brief. LeadFlow scores it, assigns a manager and tracks delivery to CRM, Sheets and Telegram independently. If one destination goes offline, the other two keep their receipts.

## Try it in 30 seconds

1. [Open the dashboard](https://spqr2024.github.io/leadflow/) and choose **Simulate outage**. Submit a fictional enquiry.
2. Watch CRM recover after two failed attempts. Open the lead to inspect its score and channel history.
3. Visit **Manual review** to reconcile an uncertain delivery. Reload to reset the simulation.

The public demo runs in your browser with fictional data and accelerated retries. No signup or API keys are needed. The [local installation](INSTALLATION.md) runs five real n8n workflows against PostgreSQL with mock providers by default.

| 100 synthetic briefs | 300 mock deliveries | 1 attempt per delivery |
|:---:|:---:|:---:|
| 5 concurrent submissions | 3 independent channels | [View test evidence](portfolio/load.json) |

[Case study](portfolio/CASE.md) · [Operator guide](docs/OPERATOR.md) · [Mobile view](portfolio/dashboard-390.jpg) · [Acceptance report](FINAL_INTEGRATION_AUDIT.md) · [Latest release](https://github.com/spqr2024/leadflow/releases/latest)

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

Use [Windows setup](INSTALLATION.md) for the tested native path. See [GitHub Actions](https://github.com/spqr2024/leadflow/actions/workflows/check.yml) for Compose test results. The [sample inputs](examples/events.json) work without Forma. To see a real intake, connect the [local Forma server](docs/FORMA_INTEGRATION.md). The [public site](https://spqr2024.github.io/forma-studio/en/estimate/) demonstrates routing entirely in the browser.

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
