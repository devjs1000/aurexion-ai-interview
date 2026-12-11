# Task 8: Reliable Kafka order pipeline

Code: `src/producer.js` (order-service), `src/inventory-consumer.js`, `src/dlt.js` (retry + dead-letter helper).

## Flow

```mermaid
flowchart LR
  OS[order-service] -->|OrderPlaced key=orderId| OP[(orders.placed)]
  OP --> INV[inventory-service]
  OP --> PAY[payment-service]
  OP --> AN[analytics-service]
  INV -->|reserved / failed| IR[(inventory.results)]
  PAY -->|completed / failed| PR[(payment.results)]
  IR --> SAGA[order-service saga]
  PR --> SAGA
  SAGA -->|both OK| OC[(orders.confirmed)]
  SAGA -->|either failed| OX[(orders.cancelled)]
  OC --> NOTI[notification-service]
  OX --> NOTI
  OX -->|release stock / refund| INV & PAY
  OC & OX & IR & PR --> AN
```

## 1. Topics and consumer groups

| Topic | Key | Producer | Consumer groups |
|---|---|---|---|
| `orders.placed` | orderId | order-service | `inventory-service`, `payment-service`, `analytics-service` |
| `inventory.results` | orderId | inventory | `order-saga`, `analytics-service` |
| `payment.results` | orderId | payment | `order-saga`, `analytics-service` |
| `orders.confirmed` / `orders.cancelled` | orderId | order-service saga | `notification-service`, `analytics-service`; `inventory-service` + `payment-service` on cancelled (compensation) |
| `<topic>.dlt` | same as source | any consumer | ops tooling / replay job |

- **One consumer group per service.** Each service gets its own copy of every event (fan-out). Instances inside a group share partitions (scale-out).
- **Key = orderId everywhere.** All events for one order land on the same partition, so they're processed in order.
- **Notification listens to the *outcome*, not `orders.placed`.** We never email "order confirmed" before payment has actually gone through.

## 2. No double-processing on retry

Kafka delivers at-least-once, so consumers must be idempotent.

- **Producer:** `idempotent: true` (+ `acks: all`) stops the broker from writing duplicates when the producer retries a send.
- **Inventory:** inside **one DB transaction**, insert `(consumer, eventId)` into `processed_events` and run the conditional `UPDATE products SET stock = stock - qty WHERE stock >= qty`. A redelivered event hits the primary key conflict and is skipped. Offsets are committed only after the transaction commits.
- **Payment:** same `processed_events` check, and also pass `orderId` as the **idempotency key** to the payment provider (e.g. Stripe `Idempotency-Key`). If we crash after charging but before recording it, the retry gets the original charge back instead of charging twice.
- `eventId` is deterministic (`order-placed-<orderId>`), so even a re-published event dedupes.

## 3. Payment fails: do the others still run?

Yes, and that's intentional. The services are decoupled, so payment failing doesn't block anyone else's consumption. We handle it with a **choreographed saga**:

- Inventory **reserves** stock straight away, in parallel with payment.
- Payment publishes `PaymentFailed`. The saga emits `orders.cancelled`.
- Inventory consumes `orders.cancelled` → releases the reservation (compensating action, also idempotent).
- Notification sends "payment failed" instead of "confirmed".
- Analytics logs every event, including failures.

A failed **charge** is a business result (a normal event), not an error. Only technical failures go to retry/DLT.

## 4. Manual vs automatic offset commit

| Service | Commit | Why |
|---|---|---|
| inventory, payment | **manual**, after the DB transaction commits | Money and stock. With auto-commit, the offset can be committed before processing finishes, and a crash then loses the event |
| order saga | manual | Drives state changes |
| notification | manual + dedupe on eventId | A lost email is bad; duplicates are annoying but dedupe handles them |
| analytics | **auto** is OK | High volume. Writes to an idempotent/upsert sink, and losing or duplicating one event in a batch is acceptable for reporting |

Commit `offset + 1` (the next offset to read). If the service crashes before committing, the message is redelivered, and idempotency makes that safe.

## 5. Dead-letter topic

See `src/dlt.js`:

1. Retry in-process 3× with exponential backoff for transient errors (DB timeout).
2. Non-retryable errors (bad JSON, failed schema check) skip the retries.
3. Still failing → publish the **original key/value** to `<topic>.dlt`. Headers carry the error, the original topic/partition/offset and a timestamp.
4. **Then** commit the offset, so one poison message doesn't block the partition.
5. If the DLT write itself fails, don't commit; the message will be redelivered.
6. Alert on DLT lag. A replay script republishes fixed messages to the source topic.

For long outages (e.g. payment provider down for minutes), add delayed retry topics (`orders.placed.retry.1m`, `.retry.10m`) before the DLT, so you're not blocking the partition with long sleeps.

## Production notes

- **Transactional outbox** in order-service (and for result events). Writing the order and then calling `send()` is a dual write; a crash in between loses the event.
- Topics: replication factor 3, `min.insync.replicas=2`, partitions sized for peak consumer parallelism.
- Use a schema registry (Avro/JSON Schema) with a `version` field on events.
