import { defineConfig } from "vitest/config"
import tsconfigPaths from "vite-tsconfig-paths"

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    environment: "node",
    globals: true,
    // Old copies of the project live in .claude/worktrees; never run their tests.
    // DANGER — these tests write to and delete from a REAL database. On 2026-11-25 one of
    // them failed during setup and its cleanup ("delete posts where id = <empty>") wiped
    // every post on the shared Neon database. They must NEVER run against Neon, so they are
    // skipped unless a separate throwaway test database is set in TEST_DATABASE_URL.
    exclude: [
      "**/node_modules/**", "**/.claude/**", "**/.next/**",
      ...(process.env.TEST_DATABASE_URL && !process.env.TEST_DATABASE_URL.includes("neon.tech")
        ? []
        : [
            "tests/ban-evasion-detection.test.ts",
            "tests/notification-nullable-sender.test.ts",
            "tests/post-appeal.test.ts",
            "tests/post.report.test.ts",
            "tests/report-unique.test.ts",
            "tests/schema-enforcement-fields.test.ts",
          ]),
    ],
    env: Object.fromEntries(
      (() => {
        const fs = require("fs")
        const path = require("path")
        const envFile = path.resolve(__dirname, ".env.local")
        if (!fs.existsSync(envFile)) return []
        return fs.readFileSync(envFile, "utf-8")
          .split("\n")
          .filter((line: string) => line.includes("=") && !line.startsWith("#"))
          .map((line: string) => {
            const idx = line.indexOf("=")
            const key = line.slice(0, idx).trim()
            const val = line.slice(idx + 1).trim().replace(/^"|"$/g, "")
            return [key, val]
          })
          // Tests talk to the throwaway test database, never the real one.
          .map(([key, val]: string[]) =>
            key === "DATABASE_URL" && process.env.TEST_DATABASE_URL ? [key, process.env.TEST_DATABASE_URL] : [key, val])
      })()
    ),
  },
})
