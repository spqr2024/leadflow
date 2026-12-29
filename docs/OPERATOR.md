# Operator walkthrough

1. Open dashboard/index.html in a browser for an offline simulation. Use fictional names. Try **Simulate outage**. Two failed CRM attempts resolve in about six seconds. Inspect the lead to see why it was assigned, then mark it contacted. Reload to reset.
2. Open **Manual review**. Verify delivery independently. Record an existing receipt or explicitly confirm absence before retrying. Never do both. Check the activity log. Export the filtered list as CSV.
3. For persisted test data, start the [native stack](../INSTALLATION.md) with all providers in mock mode and run `pnpm run dashboard`. Open the private URL printed by that process. Keep it on this machine. The operator endpoint binds to 127.0.0.1 on port 8790. Close the tab and stop the process after use.
4. **Local n8n** reads the latest 500 leads. Metrics describe that window. A new test lead passes through the real webhook. Reopen details after refresh to see changes. Real retry delays start at one and five minutes. Switching to **Demo data** changes the visible dataset. Local jobs continue running.

Never deploy the operator process to static hosting. Only the dashboard folder can be served as a static demonstration. Keep its font license. No production account is required.
