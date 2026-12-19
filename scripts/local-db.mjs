// A real Postgres engine (PGlite) on your machine, so nobody has to install a
// database. Data is kept in .local-db. Delete that folder to start again.
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const port = 5433;

// Returns a function that disconnects everyone and closes the data files.
export async function startDatabase() {
  const db = await PGlite.create("./.local-db");
  const server = new PGLiteSocketServer({ db, port, host: "127.0.0.1", maxConnections: 20 });
  await server.start();
  console.log(`Local database ready on port ${port}. Keep this window open.`);
  return async () => {
    await server.stop();
    await db.close();
    console.log("Local database closed.");
  };
}

// `npm run db` runs this file directly. `npm run dev` imports it instead.
if (import.meta.main) {
  const stopDatabase = await startDatabase();
  let stopping = false;
  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
    process.on(signal, async () => {
      if (stopping) return;
      stopping = true;
      await stopDatabase();
      process.exit(0);
    });
  }
}
