import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const mode = args[0] || "dev"; // "dev" | "start" | "push" | "seed"
const extraArgs = args.slice(1);

const rootDir = process.cwd();
const pgDataDir = path.join(rootDir, ".pgdata");
const dbUrl =
  process.env.DATABASE_URL ||
  "postgresql://postgres:postgres@127.0.0.1:5433/postgres?schema=public&connection_limit=1";

function runNpmCmdAsync(cmdArgs) {
  return new Promise((resolve) => {
    const isWin = process.platform === "win32";
    const bin = isWin ? "npx.cmd" : "npx";
    const child = spawn(bin, cmdArgs, {
      stdio: "inherit",
      env: { ...process.env, DATABASE_URL: dbUrl },
      shell: isWin,
    });
    child.on("close", (code) => resolve({ status: code ?? 1 }));
    child.on("error", () => resolve({ status: 1 }));
  });
}

async function main() {
  let db = null;
  let server = null;

  if (process.env.USE_EXTERNAL_DB !== "true") {
    fs.mkdirSync(pgDataDir, { recursive: true });
    console.log(`[TeamPulse DB] Starting local PostgreSQL engine in ${pgDataDir}...`);
    db = new PGlite(pgDataDir);
    await db.waitReady;

    server = new PGLiteSocketServer({
      db,
      host: "127.0.0.1",
      port: 5433,
      maxConnections: 10,
    });
    await server.start();
    console.log("[TeamPulse DB] Local PostgreSQL listening on 127.0.0.1:5433");
  }

  const shutdown = async (code = 0) => {
    if (server) {
      await server.stop().catch(() => {});
    }
    if (db) {
      await db.close().catch(() => {});
    }
    process.exit(code);
  };

  process.on("SIGINT", () => shutdown(0));
  process.on("SIGTERM", () => shutdown(0));

  if (mode === "push") {
    const res = await runNpmCmdAsync(["prisma", "db", "push", "--skip-generate"]);
    await shutdown(res.status ?? 0);
    return;
  }

  if (mode === "seed") {
    const res = await runNpmCmdAsync(["tsx", "prisma/seed.ts"]);
    await shutdown(res.status ?? 0);
    return;
  }

  // Ensure schema is pushed before starting Next.js
  console.log("[TeamPulse DB] Syncing Prisma schema to PostgreSQL...");
  const pushRes = await runNpmCmdAsync(["prisma", "db", "push", "--skip-generate"]);
  if (pushRes.status !== 0) {
    console.error("[TeamPulse DB] Prisma schema sync failed.");
    await shutdown(pushRes.status ?? 1);
    return;
  }

  const isWin = process.platform === "win32";
  const nextBin = isWin ? "npx.cmd" : "npx";
  const port = process.env.PORT || "3000";
  const host = process.env.HOST || "0.0.0.0";
  const nextArgs = ["next", mode, "-p", port, "-H", host, ...extraArgs];

  console.log(`[TeamPulse] Starting Next.js (${mode}) on http://${host === "0.0.0.0" ? "localhost" : host}:${port} ...`);
  const child = spawn(nextBin, nextArgs, {
    stdio: "inherit",
    env: { ...process.env, DATABASE_URL: dbUrl },
    shell: isWin,
  });

  child.on("close", async (code) => {
    await shutdown(code ?? 0);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
