import pg from "pg";
import { resolve } from "node:path";
import { existsSync } from "node:fs";
if (existsSync(".env")) process.loadEnvFile();
export const env = process.env;
if (!env.POSTGRES_PASSWORD || !env.WEBHOOK_SECRET || !env.N8N_ENCRYPTION_KEY)
  throw Error("Configure .env");
export const config = {
  host: env.PGHOST || "127.0.0.1",
  user: env.POSTGRES_USER || "leadflow",
  port: Number(env.PGPORT || 55439),
  password: env.POSTGRES_PASSWORD,
  database: env.POSTGRES_DB || "leadflow",
};
export async function connect() {
  const c = new pg.Client(config);
  await c.connect();
  return c;
}
export const nenv = {
  ...env,
  DB_TYPE: "postgresdb",
  DB_POSTGRESDB_DATABASE: config.database,
  DB_POSTGRESDB_HOST: config.host,
  DB_POSTGRESDB_PORT: String(config.port),
  DB_POSTGRESDB_USER: config.user,
  DB_POSTGRESDB_PASSWORD: config.password,
  DB_POSTGRESDB_SCHEMA: env.LF_REIMPORT === "yes" ? "engine_check" : "engine",
  N8N_LISTEN_ADDRESS: "127.0.0.1",
  N8N_HOST: "localhost",
  N8N_PROTOCOL: "http",
  N8N_USER_FOLDER: resolve(".local/n8n"),
  N8N_DIAGNOSTICS_ENABLED: "false",
  N8N_VERSION_NOTIFICATIONS_ENABLED: "false",
  N8N_TEMPLATES_ENABLED: "false",
  EXECUTIONS_DATA_SAVE_ON_SUCCESS: "none",
  EXECUTIONS_DATA_SAVE_ON_ERROR: "none",
  EXECUTIONS_DATA_SAVE_MANUAL_EXECUTIONS: "false",
  GENERIC_TIMEZONE: "Europe/Kyiv",
  N8N_LOG_LEVEL: "warn",
};
