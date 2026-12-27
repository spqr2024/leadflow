# Credentials and provider boundaries

Run the demo without external credentials. The bootstrap imports one locally generated Postgres credential with ID LeadFlowPostgres, then removes the transient native JSON. For manual import create this credential, select it in all Postgres nodes, install both migrations, configure the secret hash via setup and publish all five workflows. Keep demo and live instances separate.

The Delivery HTTP Request node is shared across channels. The [adapter](../tools/live.mjs) maps the provider APIs. To configure a separate authorised environment, create a Header Auth credential in n8n for X-Adapter-Secret, select Generic Credential Type on Dispatch by channel, and set the matching ADAPTER_SECRET on the adapter. Set ALLOW_REAL_DELIVERY to approved only in that environment. Enable only the desired LIVE_CRM, LIVE_SHEETS or LIVE_TELEGRAM switch with yes. The provided Compose service is configured for mocks only. Never run the test suite against real providers.

- HubSpot needs HUBSPOT_TOKEN, HUBSPOT_STAGE and HUBSPOT_PIPELINE, contact and deal read/write access and a custom unique deal property leadflow_id. The adapter upserts by email and task key, then links the records.
- Sheets needs a short-lived GOOGLE_TOKEN and SHEET_ID. Create a dedicated Leads tab using the [template](../examples/Leads.csv). Preallocate rows. Row lead_id + 1 is reserved. Do not reorder rows. Refresh expired tokens outside the demo.
- Telegram needs TELEGRAM_TOKEN and a private manager group MANAGER_CHAT_ID. A negative group ID is required. Never point this at a customer. No comments or emails are forwarded. Set card_base in lf.settings to a protected operator URL ending in / for non-local testing.

These adapters have request-shape tests with stubbed fetch only. No external accounts were used. See [Sheets update](https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets.values/update), [Telegram](https://core.telegram.org/bots/api#sendmessage) and [HubSpot](https://developers.hubspot.com/docs/api-reference/crm-deals-v3/guide).
