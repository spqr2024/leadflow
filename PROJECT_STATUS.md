# LeadFlow 1.1.0

**Release scope** · Local portfolio demonstration with fictional briefs. The source repository, offline dashboard and media kit can be reviewed independently. No hosted release or provider account is required.

## What to open

- [Interactive demo](LeadFlow-Demo.html) for the standalone dashboard
- [Walkthrough](portfolio/leadflow.mp4) for the 74-second captioned tour
- [Installation](INSTALLATION.md) and [operator guide](docs/OPERATOR.md) for a real n8n instance using simulated destinations
- [Test report](FINAL_INTEGRATION_AUDIT.md), [reproduction](TESTING.md) and [inventory](MANIFEST.txt)

## Verified locally

The five workflows were imported, published and upgraded after a backup. The 1.1 release adds separate delivery branches, capped leases, a restricted PostgreSQL workflow login, receipt reconciliation and local summary routing. The private dashboard creates real webhook events on the local stack. Its offline counterpart simulates the same operator journey without credentials.

The native stack processed a 100-lead batch and completed all 300 simulated deliveries. The restart drill recovered one queued Forma event after restarting both applications. Delivery to external accounts was disabled throughout.

## Remaining validation

Docker Desktop and a Linux container backend were unavailable. The Compose and Actions configurations parsed as YAML. See the CI history below for subsequent hosted checks. Browser checks used emulated widths on Windows. Live provider accounts and a running Ollama model were outside the test environment. Review [deployment boundaries](DEPLOYMENT.md) before any real deployment.

[Public sandbox](https://spqr2024.github.io/leadflow/) · [Release files](https://github.com/spqr2024/leadflow/releases) · [CI history](https://github.com/spqr2024/leadflow/actions)
