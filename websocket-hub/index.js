import http from "node:http";
import { attachHub, sendToUser, broadcast } from "./src/hub.js";

if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET is required");
  process.exit(1);
}

const server = http.createServer();
attachHub(server, { path: "/ws" });

const PORT = Number(process.env.PORT) || 3002;
server.listen(PORT, () => console.log(`WS hub on ws://localhost:${PORT}/ws?token=...`));

// Other modules (HTTP routes, queue consumers) import these to push events.
export { sendToUser, broadcast };
