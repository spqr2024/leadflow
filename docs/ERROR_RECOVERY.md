# Operator recovery

Check lf.deliveries for manual, retry and sending rows. Inspect lf.audit by lead_id. Do not copy payloads into tickets. Each channel has its own lease, delay and receipt. A temporary error waits 60, 300 and 1800 seconds before the next attempt. A server rate-limit hint can extend the delay. Configuration errors require review immediately.

An expired lease or missing Telegram response goes to manual review. Check the group first. If delivery is confirmed, record the receipt after independent verification. When absence is confirmed, use a named operator and the actual job ID, for example SELECT lf.review(123,'operator-demo',true). The function accepts only manual rows and writes an audit entry. A repeated call cannot queue an already queued job.

Mark a manager response using SELECT lf.set_status(123,'contacted','operator-demo') with a lead ID. Won and lost are terminal. Changing state prevents further reminders. Reconcile in-flight messages separately.
