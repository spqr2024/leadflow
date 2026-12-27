# POST /webhook/leadflow/v1

Send application/json and X-Webhook-Secret from the server. Never send a secret from a static page. [Event schema](../database/event.schema.json) · [20 synthetic inputs](../examples/events.json).

| Fields | Destination |
|---|---|
| source, event_id, request_id, created_at | lf.events. Matching UUIDs, UTC timestamp, source forma |
| email, name | Lowercase email links lf.contacts to independent leads |
| service, area_m2, package, timeline | Design needs integer area 20–1000 and a package. Consultation permits null or omitted area and package |
| estimate_min_usd, estimate_max_usd | Ordered nonnegative integer fees. Score the lower value |
| locale, comment, project_id, consent | English or Ukrainian, optional short context, consent required |

The public request limit is 32 KiB. The workflow checks Content-Length and the encoded JSON size. Enforce a hard byte cap at the ingress proxy for streaming clients. The SQL validator also checks equal identifiers and ordered fees. PostgreSQL hashes canonical JSONB, so property order does not change the result.

A new commit returns HTTP 202 with status accepted, event_id and lead_id. An identical replay returns 200 with status duplicate and the prior ID. Changed valid content under the same key returns 409. Other responses include 401 for invalid authentication, 413 for excess size, 422 for validation and 503 through the database node error path. A transport failure before n8n responds must be retried by the sender.
