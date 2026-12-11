-- Query 1: All orders for a given customer with total order value, newest first.
-- $1 = customer id. LEFT JOIN so an order with no items still shows (total 0).
-- unit_price is the price at purchase time, so we use it, not products.price.
SELECT
  o.id,
  o.status,
  o.created_at,
  COALESCE(SUM(oi.qty * oi.unit_price), 0)::NUMERIC(12,2) AS order_total
FROM orders o
LEFT JOIN order_items oi ON oi.order_id = o.id
WHERE o.customer_id = $1
GROUP BY o.id
ORDER BY o.created_at DESC, o.id DESC;


-- Query 2: Top 5 best-selling products by total qty sold across paid orders.
-- If "sold" should also count orders that moved on to shipped, use
-- status IN ('paid', 'shipped') instead.
SELECT
  p.id,
  p.name,
  SUM(oi.qty) AS total_qty_sold
FROM order_items oi
JOIN orders o   ON o.id = oi.order_id
JOIN products p ON p.id = oi.product_id
WHERE o.status = 'paid'
GROUP BY p.id, p.name
ORDER BY total_qty_sold DESC, p.id
LIMIT 5;


-- Query 3: Customers who have never placed an order.
-- NOT EXISTS is NULL-safe (unlike NOT IN) and the planner turns it into an anti-join.
SELECT c.id, c.email, c.name
FROM customers c
WHERE NOT EXISTS (
  SELECT 1 FROM orders o WHERE o.customer_id = c.id
);
