// Runs the app for development. When DATABASE_URL points at the local database,
// this also starts it, and fills it with the demo data the first time. Without
// that, every sign-in fails because nothing answers on the database port.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync, readFileSync } from "node:fs";
import { connect } from "node:net";
import { parseEnv } from "node:util";
import pg from "pg";
import { startDatabase } from "./local-db.mjs";

const file = existsSync(".env.local") ? parseEnv(readFileSync(".env.local", "utf8")) : {};
const connectionString = process.env.DATABASE_URL ?? file.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL is missing. Copy .env.example to .env.local and fill it in. See README.md.");
  process.exit(1);
}

let next;
let stopping = false;
let stopDatabase = async () => {};

// Ctrl+C reaches Next.js directly from the terminal. This only keeps the script
// alive until Next.js is done, so the database closes last, with nobody using it.
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  process.on(signal, () => {
    if (stopping) return;
    stopping = true;
    if (signal === "SIGTERM") next?.kill(signal);
    setTimeout(() => next?.kill("SIGKILL"), 5000).unref();
  });
}

const { hostname, port } = new URL(connectionString);
if (["127.0.0.1", "localhost"].includes(hostname) && port === "5433") {
  // `npm run db` may already be running in another window.
  if (!(await isListening(5433))) stopDatabase = await startDatabase();
  if (!(await hasTables())) {
    // Not spawnSync: the database runs in this process and has to keep answering.
    const seed = spawn(process.execPath, ["--env-file-if-exists=.env.local", "scripts/seed.ts"], { stdio: "inherit" });
    const [code] = await once(seed, "exit");
    if (code !== 0) {
      await stopDatabase();
      process.exit(1);
    }
  }
}

if (!stopping) {
  next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", ...process.argv.slice(2)], { stdio: "inherit" });
  const [code] = await once(next, "exit");
  await stopDatabase();
  process.exit(stopping ? 0 : (code ?? 1));
}
await stopDatabase();
process.exit(0);

function isListening(port) {
  return new Promise((resolve) => {
    const socket = connect(port, "127.0.0.1");
    socket.once("connect", () => (socket.destroy(), resolve(true)));
    socket.once("error", () => resolve(false));
  });
}

async function hasTables() {
  const client = new pg.Client({ connectionString });
  await client.connect();
  const { rows } = await client.query("select to_regclass('public.users') as name");
  await client.end();
  return rows[0].name !== null;
}
