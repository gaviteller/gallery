/**
 * Saves a full copy of the real Gallery database on this computer. It only reads.
 *
 *   node scripts/backup-real-db.mjs
 *
 * Copies go to <your user folder>/gallery-backups. They hold members' private data, so never put
 * them in this project or on GitHub. Old copies are never deleted by this script.
 * To get data back, see restore-backup.mjs.
 */
import { mkdirSync, statSync, renameSync } from "fs"
import { homedir } from "os"
import { join } from "path"
import { realDatabase, runTool } from "./db-tools.mjs"

const folder = join(homedir(), "gallery-backups")
mkdirSync(folder, { recursive: true })
const name = `gallery_${new Date().toISOString().slice(0, 19).replace(/[T:]/g, "-")}.dump`
const unfinished = join(folder, `unfinished_${name}`)

runTool("pg_dump", ["--format=custom", "--no-owner", "--no-acl", "--no-statistics", `--file=${unfinished}`], realDatabase())

// A copy only gets its real name once it can be read back and holds the tables that matter.
const contents = runTool("pg_restore", ["--list", unfinished], realDatabase())
for (const table of ["User", "Post", "Commission", "ShopItem", "Story", "Follow", "ImageBlob"]) {
  if (!contents.includes(`TABLE DATA public ${table} `)) throw new Error(`The backup has no ${table} table. Do not rely on ${unfinished}.`)
}
renameSync(unfinished, join(folder, name))
console.log(`Backup saved: ${join(folder, name)} (${(statSync(join(folder, name)).size / 1048576).toFixed(1)} MB)`)
