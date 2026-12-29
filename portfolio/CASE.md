# Lead routing and CRM automation with n8n

## Portfolio case

A design practice needs to distinguish a repeated form submission from a second project for the same person. I built an independent intake service with n8n and PostgreSQL. An event ID identifies the submission. Email identifies the contact. Each channel can recover without replaying other successful work.

In a local test, twenty new briefs and five replays produced twenty primary receipts per simulated destination. A separate CRM test failed twice before succeeding while Sheets and Telegram ran once each. The linked recording uses synthetic data. These are engineering checks, not client results.

## Explore version 1.1

Open the [interactive dashboard](../dashboard/index.html) from the extracted package or watch the [captioned walkthrough](leadflow.mp4). Try a CRM outage and inspect delivery attempts. In a [separate local run](load.json), the mock stack processed 100 briefs and 300 delivery confirmations. The 18-second [preview](preview.gif) shows the accelerated browser simulation.

## Upwork

I build n8n workflows that route website enquiries to a CRM, shared spreadsheet and internal manager chat. This sample includes transparent scoring, duplicate prevention and recovery for interrupted deliveries.

## Freelancer

A self-hosted lead automation demo with five editable n8n workflows, PostgreSQL, a webhook contract, automated tests and a local provider simulator. It runs independently of the example website.

## LinkedIn

A CRM outage should not force someone to resubmit a design brief. I connected my bilingual Forma Studio concept to a PostgreSQL-backed n8n pipeline and tested recovery by restarting both services. The demo shows what survives the interruption and which outcomes require human review.
