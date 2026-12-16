// A real Postgres engine (PGlite) on your machine, so nobody has to install a
// database. Data is kept in .local-db. Delete that folder to start again.
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const port = 5433;
const db = await PGlite.create("./.local-db");
const server = new PGLiteSocketServer({ db, port, host: "127.0.0.1", maxConnections: 20 });
await server.start();
console.log(`Local database ready on port ${port}. Keep this window open.`);

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, async () => {
    await server.stop();
    await db.close();
    process.exit(0);
  });
}
