// Consumer (inventory-service)
import pg from "pg";
import { Partitioners } from "kafkajs";
import { kafka, TOPICS } from "./kafka.js";
import { processWithDlt, NonRetryableError } from "./dlt.js";

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

const consumer = kafka.consumer({ groupId: "inventory-service" });
const producer = kafka.producer({
  idempotent: true,
  maxInFlightRequests: 1,
  createPartitioner: Partitioners.DefaultPartitioner,
});

/*
 * Tables used (besides products):
 *   CREATE TABLE processed_events (
 *     consumer   TEXT NOT NULL,
 *     event_id   TEXT NOT NULL,
 *     processed_at TIMESTAMPTZ DEFAULT now(),
 *     PRIMARY KEY (consumer, event_id)
 *   );
 */

const parse = (message) => {
  try {
    const event = JSON.parse(message.value.toString());
    if (!event?.eventId || !Array.isArray(event?.data?.items)) {
      throw new Error("missing eventId or items");
    }
    return event;
  } catch (err) {
    throw new NonRetryableError(`invalid message: ${err.message}`);
  }
};

/**
 * Reserve stock for every item in ONE transaction, together with the
 * "processed" marker. If the same event comes again (redelivery after a
 * crash, consumer rebalance), the marker insert does nothing and we skip it.
 * Returns the result event to publish, or null if this was a duplicate.
 */
async function reserveStock(event) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const marker = await client.query(
      `INSERT INTO processed_events (consumer, event_id) VALUES ('inventory', $1)
       ON CONFLICT DO NOTHING`,
      [event.eventId],
    );
    if (marker.rowCount === 0) {
      await client.query("ROLLBACK");
      return null; // already processed
    }

    // Lock rows in a fixed order (product id) to avoid deadlocks between
    // orders that share products.
    const items = [...event.data.items].sort((a, b) => a.productId - b.productId);
    for (const { productId, qty } of items) {
      // Conditional decrement: never goes below 0, no read-then-write race.
      const res = await client.query(
        `UPDATE products SET stock = stock - $2 WHERE id = $1 AND stock >= $2`,
        [productId, qty],
      );
      if (res.rowCount === 0) {
        // Business failure, not an error: roll back the stock changes but
        // still record the event as processed so it isn't retried.
        await client.query("ROLLBACK");
        await pool.query(
          `INSERT INTO processed_events (consumer, event_id) VALUES ('inventory', $1)
           ON CONFLICT DO NOTHING`,
          [event.eventId],
        );
        return { type: "InventoryFailed", reason: "OUT_OF_STOCK", productId };
      }
    }

    await client.query("COMMIT");
    return { type: "InventoryReserved" };
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err; // DB/network error: retryable
  } finally {
    client.release();
  }
}

async function handleOrderPlaced(message) {
  const event = parse(message);
  const result = await reserveStock(event);
  if (!result) return;

  // Tell the order saga what happened. Keyed by order id like everything else.
  // (If this send fails after COMMIT, the redelivery is skipped as a
  // duplicate and the result is lost. A transactional outbox closes that gap.)
  await producer.send({
    topic: TOPICS.INVENTORY_RESULTS,
    acks: -1,
    messages: [
      {
        key: String(event.data.id),
        value: JSON.stringify({
          ...result,
          orderId: event.data.id,
          causationId: event.eventId,
          occurredAt: new Date().toISOString(),
        }),
      },
    ],
  });
}

export async function startInventoryConsumer() {
  await Promise.all([consumer.connect(), producer.connect()]);
  await consumer.subscribe({ topic: TOPICS.ORDERS_PLACED, fromBeginning: false });

  await consumer.run({
    autoCommit: false, // commit only after the stock update is durable
    eachMessage: async ({ topic, partition, message }) => {
      await processWithDlt({
        producer,
        topic,
        partition,
        message,
        handler: handleOrderPlaced,
      });

      // Commit the NEXT offset (Kafka semantics: "next message to read").
      // Reached on success OR after the message was parked on the DLT.
      // If we crash before this line, the message is redelivered and the
      // processed_events check makes the retry a no-op.
      await consumer.commitOffsets([
        { topic, partition, offset: (BigInt(message.offset) + 1n).toString() },
      ]);
    },
  });
}

const shutdown = async () => {
  await consumer.disconnect().catch(() => {});
  await producer.disconnect().catch(() => {});
  await pool.end().catch(() => {});
  process.exit(0);
};
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

if (import.meta.url === `file://${process.argv[1]}`) {
  startInventoryConsumer().catch((err) => {
    console.error("inventory consumer crashed:", err);
    process.exit(1);
  });
}
