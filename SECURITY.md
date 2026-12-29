# Security

This is a synthetic local demonstration. Never expose the editor setup page or the test adapter to the internet. Use generated, unique secrets. Keep .env, .local, cookies, database backups and credentials out of Git and shared archives. Restrict file access to the operator. Configure the editor owner before sharing a machine.

The workflow checks a secret hash in PostgreSQL. The header is present in transient input, so execution payload saving is disabled. Do not pin data or enable verbose request logging. Production environments need separate least-privilege roles, ingress authentication and size limits before parsing. Encrypt backups, rotate credentials and define retention rules. A running demo stores synthetic contact data in its database.

Only structured, non-contact fields may enter the optional loopback model. It cannot dispatch work or change qualification. Report concerns privately without real lead data.

The 1.1 workflow credential uses lf_workflows with schema usage and data privileges in lf. The local adapter, operator and n8n metadata services still use the demo owner. Keep the cluster dedicated to one installation. The native dashboard rejects live mode and requires its random session key plus a matching browser origin. Its latest-500 query is intended for small synthetic datasets.
