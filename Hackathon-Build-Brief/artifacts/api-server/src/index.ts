import app from "./app";
import { logger } from "./lib/logger";

// Replit and `vercel dev` inject PORT; the fallback keeps the server
// startable on hosts that route to the listener without one (Vercel
// captures app.listen() and ignores the port value).
const rawPort = process.env["PORT"] ?? "8080";

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");
});

// Vercel's Express runtime accepts either the app.listen() pattern above
// or a default-exported app; exporting both keeps every host happy.
export default app;
