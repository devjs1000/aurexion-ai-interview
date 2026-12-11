-- Postgres indexes PRIMARY KEY and UNIQUE columns automatically
-- (customers.email is already covered). It does NOT index foreign keys.

-- Query 1 (orders by customer, newest first) and Query 3 (NOT EXISTS lookup by customer_id).
-- Composite index: filters by customer_id and returns rows already sorted by created_at.
CREATE INDEX idx_orders_customer_created ON orders (customer_id, created_at DESC);

-- Join from orders -> order_items (Query 1, Query 2). Also speeds up
-- FK checks when an order is deleted.
CREATE INDEX idx_order_items_order_id ON order_items (order_id);

-- Group/join by product (Query 2), and FK checks when a product is deleted.
-- INCLUDE qty lets a "sales per product" query use an index-only scan.
CREATE INDEX idx_order_items_product_id ON order_items (product_id) INCLUDE (qty);

-- Query 2 filters on status = 'paid'. A partial index stays small and only
-- covers the rows we report on. Skip it if most orders end up 'paid' anyway,
-- since then a sequential scan is just as fast.
CREATE INDEX idx_orders_paid ON orders (id) WHERE status = 'paid';
