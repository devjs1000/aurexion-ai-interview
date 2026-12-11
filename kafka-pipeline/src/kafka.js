import { Kafka, logLevel } from "kafkajs";

export const kafka = new Kafka({
  clientId: process.env.SERVICE_NAME ?? "order-pipeline",
  brokers: (process.env.KAFKA_BROKERS ?? "kafka:9092").split(","),
  logLevel: logLevel.WARN,
});

export const TOPICS = {
  ORDERS_PLACED: "orders.placed",
  ORDERS_CONFIRMED: "orders.confirmed",
  ORDERS_CANCELLED: "orders.cancelled",
  INVENTORY_RESULTS: "inventory.results", // reserved | failed | released
  PAYMENT_RESULTS: "payment.results", // completed | failed
  dlt: (topic) => `${topic}.dlt`,
};
