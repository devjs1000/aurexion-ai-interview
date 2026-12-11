# Task 4: PostgreSQL schema + queries

- `schema.sql`: the schema as given
- `queries.sql`: Query 1–3 (`$1` = customer id in Query 1)
- `indexes.sql`: indexes to add, with the reason for each

## Indexes (summary)

| Index | Used by | Why |
|---|---|---|
| `orders (customer_id, created_at DESC)` | Q1, Q3 | Postgres does not index FKs by itself. Filters by customer and returns rows already sorted, so there's no sort step |
| `order_items (order_id)` | Q1, Q2 | Join orders → items. Also keeps FK checks fast on order delete |
| `order_items (product_id) INCLUDE (qty)` | Q2 | Group by product. Index-only scan for qty totals |
| `orders (id) WHERE status = 'paid'` | Q2 | Small partial index for the paid filter. Only worth it if paid orders are a small share of all orders |

`customers.email` is already indexed by its `UNIQUE` constraint.

## Schema changes worth suggesting

- `orders.customer_id`, `order_items.order_id` / `product_id` and `orders.status` should be `NOT NULL`. Right now an order can exist with no customer or no status.
- `CHECK (qty > 0)`, `CHECK (unit_price >= 0)`, `CHECK (stock >= 0)`, so stock can't go negative.
- `UNIQUE (order_id, product_id)` on `order_items`, so the same product isn't on one order twice.
- `ON DELETE CASCADE` on `order_items.order_id`.
- `status` could be a Postgres `ENUM` or a lookup table. `CHECK` works but is harder to change later.
