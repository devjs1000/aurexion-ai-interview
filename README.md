# aurexion-ai-interview

| # | Task | Folder | Run |
|---|---|---|---|
| 1 | React + TS filterable/sortable table | `sortable-table/` | `pnpm i && pnpm dev` |
| 2 | Redux Toolkit shopping cart | `shopping-cart/` | `pnpm i && pnpm dev` |
| 3 | Express task API (routes / controllers / middleware) | `express-server/` | `pnpm i && pnpm start` |
| 4 | PostgreSQL queries + indexes | `postgres-query/` | `psql -f schema.sql -f indexes.sql`, then `queries.sql` |
| 5 | Redis sliding-window rate limiter | `redis-rate-limiter/` | `REDIS_URL=redis://localhost:6379 pnpm start` |
| 6 | MongoDB aggregation pipelines | `mongodb-query/` | `MONGO_URI=mongodb://localhost:27017/blog node index.js` |
| 7 | WebSocket notification hub | `websocket-hub/` | `JWT_SECRET=... pnpm start` → `ws://localhost:3002/ws?token=<jwt>` |
| 8 | Kafka order pipeline design + skeleton | `kafka-pipeline/` | design in `kafka-pipeline/README.md` |
