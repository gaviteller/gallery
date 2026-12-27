/**
 * Opens a backup as a NEW database, so nothing that exists is ever overwritten.
 *
 *   node scripts/restore-backup.mjs <backup file> <new database name> <server address>
 *
 * The server address is any database on the server, for example postgresql://user:password@localhost:5432/postgres
 */
import { runTool } from "./db-tools.mjs"

const [file, name, server] = process.argv.slice(2)
if (!file || !name || !server) throw new Error("Usage: node scripts/restore-backup.mjs <backup file> <new database name> <server address>")
const address = new URL(server)

runTool("createdb", [name], address, { database: "postgres" }) // stops here if the name is already taken

// Neon adds private "pg_attver" lines that other servers refuse. They hold no data.
const neonOnly = /^ALTER TABLE ONLY .+ SET \(pg_attver=\d+\);\r?\n/gm
const part = section => runTool("pg_restore", [`--section=${section}`, "--no-owner", "--no-acl", "-f", "-", file], address).replace(neonOnly, "")
runTool("psql", ["-q", "-v", "ON_ERROR_STOP=1", "-f", "-"], address, { database: name, input: part("pre-data") })
runTool("pg_restore", ["--section=data", "--no-owner", "--no-acl", "--exit-on-error", "-d", name, file], address)
runTool("psql", ["-q", "-v", "ON_ERROR_STOP=1", "-f", "-"], address, { database: name, input: part("post-data") })
console.log(`Restored into ${name}`)
