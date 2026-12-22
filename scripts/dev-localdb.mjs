/**
 * Runs the dev site on http://localhost:3004 against the LOCAL Postgres database
 * (localhost:5432/gallery) instead of the shared Neon database.
 * Use this for any testing that creates, changes or deletes data — the live site is never touched.
 * The local database address is read from the commented "# DATABASE_URL=...localhost:5432..." line in .env.local.
 */
import { readFileSync } from "node:fs"
import { spawn } from "node:child_process"

const envText = readFileSync(new URL("../.env.local", import.meta.url), "utf8")
const match = envText.match(/^#\s*DATABASE_URL="([^"]*localhost:5432[^"]*)"/m)
if (!match) {
  console.error("No local database address found in .env.local (expected a commented # DATABASE_URL=...localhost:5432... line)")
  process.exit(1)
}

// Real environment variables win over .env.local in Next.js, so these override Neon.
const env = { ...process.env, DATABASE_URL: match[1], DIRECT_URL: match[1], NEXTAUTH_URL: "http://localhost:3004", NEXT_DIST_DIR: ".next-localdb" }
const child = spawn("npx", ["next", "dev", "-p", "3004"], { env, stdio: "inherit", shell: true })
child.on("exit", (code) => process.exit(code ?? 0))
