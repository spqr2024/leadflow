# Forma Studio 1.1 + LeadFlow 1.0

Keep two independent repositories. The public site only simulates the handoff. For real local integration:

1. Start [LeadFlow](../INSTALLATION.md) and wait for the published production webhook. Keep the adapter in mock mode.
2. In a clean Forma checkout run pnpm install --frozen-lockfile and pnpm build. Copy its .env.example to .env. Use DEMO_MODE=true, DELIVERY_MODE=leadflow, WEBHOOK_URL=http://127.0.0.1:5678/webhook/leadflow/v1 and copy the locally generated WEBHOOK_SECRET from LeadFlow. Leave libSQL empty. The Compose webhook uses the same host URL when Forma runs on Windows. From another container on the same network the receiver is http://n8n:5678/webhook/leadflow/v1.
3. Run pnpm start in Forma. Open http://127.0.0.1:3000/en/estimate. Use 80 m², Extended, Interior, a 30-day start, a brief comment, Alex Demo and alex@example.org. Submit once. The F-number refers to SQLite. The event UUID links it to the PostgreSQL ID.
4. Check the SQL below. A normal example yields score 90/A and three simulated receipts. Allow two scheduler cycles. Restarting during delivery must not alter the event ID.

```sql
SELECT l.id,l.score,l.priority,l.manager,d.channel,d.state,d.attempts
FROM lf.leads l JOIN lf.deliveries d ON d.lead_id=l.id
ORDER BY l.id DESC LIMIT 12;
```

[Contract](WEBHOOK_CONTRACT.md) · [Repeatable outage and restart check](../TESTING.md)
