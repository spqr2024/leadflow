import { writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
const secret = () => randomBytes(32).toString("hex");
writeFileSync(
  ".env",
  [
    "POSTGRES_PASSWORD=" + secret(),
    "N8N_ENCRYPTION_KEY=" + secret(),
    "WEBHOOK_SECRET=" + secret(),
    "POSTGRES_USER=leadflow",
    "POSTGRES_DB=leadflow",
    "PGPORT=55439",
    "N8N_PORT=5678",
  ].join("\n") + "\n",
  { mode: 0o600, flag: "wx" },
);
