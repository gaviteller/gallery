/** Shared by backup-real-db.mjs and restore-backup.mjs: finds PostgreSQL's own tools and passes the address privately. */
import { readFileSync, existsSync } from "fs"
import { spawnSync } from "child_process"

/** The real (Neon) database address from .env. */
export const realDatabase = () => new URL(readFileSync(".env", "utf8").match(/^DATABASE_URL="?([^"\r\n]+)/m)[1])

const FOLDERS = [18, 17].map(version => `C:/Program Files/PostgreSQL/${version}/bin`)

/** Runs a PostgreSQL tool and stops everything if it fails. The password goes in the environment, not on the command line. */
export function runTool(tool, args, address, { database, input, output } = {}) {
  const folder = FOLDERS.find(existsSync)
  if (!folder) throw new Error("PostgreSQL 17 or newer is needed on this computer.")
  const result = spawnSync(`${folder}/${tool}.exe`, args, {
    input, encoding: output === "binary" ? "buffer" : "utf8", maxBuffer: 2 ** 31 - 1,
    env: {
      ...process.env,
      PGHOST: address.hostname.replace("-pooler", ""), // backups need the direct connection
      PGPORT: address.port || "5432",
      PGUSER: decodeURIComponent(address.username),
      PGPASSWORD: decodeURIComponent(address.password),
      PGDATABASE: database ?? address.pathname.slice(1),
      PGSSLMODE: address.hostname.endsWith("neon.tech") ? "require" : "prefer",
    },
  })
  if (result.error || result.status !== 0) throw new Error(`${tool} failed: ${result.error?.message ?? String(result.stderr).slice(0, 800)}`)
  return result.stdout
}
