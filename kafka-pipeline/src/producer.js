// Producer (order-service)
import { Partitioners } from "kafkajs";
import { kafka, TOPICS } from "./kafka.js";

// idempotent: the broker drops duplicates caused by producer retries
// (network blip after the write succeeded). Needs acks = all and
// maxInFlightRequests = 1 in kafkajs to keep ordering.
export const producer = kafka.producer({
  idempotent: true,
  maxInFlightRequests: 1,
  createPartitioner: Partitioners.DefaultPartitioner, // murmur2, same as Java clients
});

let connected = false;
const ensureConnected = async () => {
  if (!connected) {
    await producer.connect();
    connected = true;
  }
};

/**
 * Publish an OrderPlaced event.
 * Key = order.id: every event for one order goes to the same partition,
 * so consumers see them in order.
 *
 * In production, write the order row + an outbox row in one DB transaction
 * and have a relay publish the outbox. Otherwise a crash between "DB commit"
 * and "send" loses the event (dual-write problem).
 */
export async function publishOrder(order) {
  await ensureConnected();

  const event = {
    eventId: `order-placed-${order.id}`, // deterministic: consumers dedupe on it
    type: "OrderPlaced",
    version: 1,
    occurredAt: new Date().toISOString(),
    data: order, // { id, customerId, items: [{ productId, qty, unitPrice }], total }
  };

  await producer.send({
    topic: TOPICS.ORDERS_PLACED,
    acks: -1, // wait for all in-sync replicas
    messages: [
      {
        key: String(order.id),
        value: JSON.stringify(event),
        headers: { "event-type": event.type, "event-id": event.eventId },
      },
    ],
  });
}

export const disconnectProducer = async () => {
  if (connected) await producer.disconnect();
  connected = false;
};
