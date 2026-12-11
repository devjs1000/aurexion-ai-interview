import { WebSocketServer, WebSocket } from "ws";
import jwt from "jsonwebtoken";

const HEARTBEAT_MS = 30_000;

/** @type {Map<string, Set<WebSocket>>} userId -> open sockets (one per tab) */
const clients = new Map();

const verifyToken = (token) => {
  // Throws if missing, expired or bad signature.
  const payload = jwt.verify(token, process.env.JWT_SECRET);
  if (!payload?.sub) throw new Error("token has no subject");
  return String(payload.sub);
};

const addSocket = (userId, ws) => {
  if (!clients.has(userId)) clients.set(userId, new Set());
  clients.get(userId).add(ws);
};

const removeSocket = (userId, ws) => {
  const sockets = clients.get(userId);
  if (!sockets) return;
  sockets.delete(ws);
  if (sockets.size === 0) clients.delete(userId); // no empty entries left behind
};

const safeSend = (ws, data) => {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(data);
    return true;
  }
  return false;
};

/** Send to every tab of one user. Returns how many sockets received it. */
export function sendToUser(userId, payload) {
  const sockets = clients.get(String(userId));
  if (!sockets) return 0;
  const data = JSON.stringify(payload); // serialize once, not per socket
  let sent = 0;
  for (const ws of sockets) if (safeSend(ws, data)) sent++;
  return sent;
}

/** Send to every connected client. */
export function broadcast(payload) {
  const data = JSON.stringify(payload);
  let sent = 0;
  for (const sockets of clients.values())
    for (const ws of sockets) if (safeSend(ws, data)) sent++;
  return sent;
}

export const connectedUsers = () => clients.size;

/**
 * Attach the hub to an existing HTTP server.
 * Auth runs during the HTTP upgrade, so a bad token gets a 401 and no socket
 * is ever opened.
 *
 * Note: tokens in the query string can end up in proxy/access logs. Use
 * short-lived tokens, or a one-time ticket from a REST endpoint.
 */
export function attachHub(server, { path = "/ws" } = {}) {
  const wss = new WebSocketServer({ noServer: true });

  server.on("upgrade", (req, socket, head) => {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname !== path) return socket.destroy();

    let userId;
    try {
      userId = verifyToken(url.searchParams.get("token"));
    } catch {
      socket.write("HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n");
      return socket.destroy();
    }

    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit("connection", ws, userId);
    });
  });

  wss.on("connection", (ws, userId) => {
    ws.isAlive = true;
    addSocket(userId, ws);

    ws.on("pong", () => {
      ws.isAlive = true;
    });
    ws.on("close", () => removeSocket(userId, ws));
    ws.on("error", (err) => {
      console.error(`ws error for user ${userId}:`, err.message);
      ws.terminate(); // triggers "close" -> cleanup
    });

    safeSend(ws, JSON.stringify({ type: "connected", userId }));
  });

  // Heartbeat: ping everyone each interval. A socket that didn't answer the
  // previous ping is dead (closed laptop, dropped network): terminate it.
  const interval = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.isAlive) {
        ws.terminate();
        continue;
      }
      ws.isAlive = false;
      ws.ping();
    }
  }, Number(process.env.HEARTBEAT_MS) || HEARTBEAT_MS);

  wss.on("close", () => clearInterval(interval));

  return wss;
}
