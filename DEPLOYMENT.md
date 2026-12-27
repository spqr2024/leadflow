# Deployment boundaries

Use a separate instance for the demo. [Installation](INSTALLATION.md) includes the Compose path. The n8n editor, webhook, adapter and database ports bind to localhost on the host. Inside Compose the adapter address is http://adapter:8787. The generator substitutes it during preparation. Do not use the native loopback exports inside a container without adjusting this address.

For a production deployment separate the database owner, n8n metadata and worker roles. Add an authenticated TLS edge, ingress size caps, secret management, alerting, retention rules, external task runners and tested recovery. Remove the mock endpoints. Never mount the demo credential exchange in an unrelated service.

## Backup drill

Stop writers. Run `node tools/snapshot.mjs backup` and protect .local/demo-backup.json. This is a data snapshot for the local simulator. It does not contain complete n8n metadata. Back up PostgreSQL, the encryption key and the n8n volume separately before upgrades. Restore the schema first and initialise mock tables with the adapter. Restore into empty tables with `node tools/snapshot.mjs restore --confirm-local-demo`. The current secret is preserved. The disposable restore test uses its own database name and requires it to be absent.

To intentionally erase only synthetic records, back up first, stop writers and run `node tools/snapshot.mjs reset --confirm-local-demo` on a disposable demo. Do not use on customer data.
