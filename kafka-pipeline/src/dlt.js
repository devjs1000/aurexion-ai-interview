import { TOPICS } from "./kafka.js";

/** Bad data that will never succeed on retry (bad JSON, failed schema check). */
export class NonRetryableError extends Error {}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Run `handler` with a few in-process retries (exponential backoff). If it
 * still fails, or the error is non-retryable, park the message on
 * `<topic>.dlt` with the error details in the headers, so the partition
 * isn't blocked by one poison message.
 *
 * If writing to the DLT itself fails, this throws. The offset is then not
 * committed and the message gets redelivered, so nothing is lost.
 */
export async function processWithDlt({
  producer,
  topic,
  partition,
  message,
  handler,
  maxAttempts = 3,
  baseDelayMs = 200,
}) {
  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await handler(message);
    } catch (err) {
      lastError = err;
      if (err instanceof NonRetryableError) break;
      if (attempt < maxAttempts) await sleep(baseDelayMs * 2 ** (attempt - 1));
    }
  }

  await producer.send({
    topic: TOPICS.dlt(topic),
    acks: -1,
    messages: [
      {
        key: message.key,
        value: message.value, // original payload untouched, for replay
        headers: {
          ...message.headers,
          "dlt-original-topic": topic,
          "dlt-original-partition": String(partition),
          "dlt-original-offset": message.offset,
          "dlt-error": String(lastError?.message ?? lastError).slice(0, 1000),
          "dlt-failed-at": new Date().toISOString(),
        },
      },
    ],
  });
}
