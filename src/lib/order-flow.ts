import type { OrderStatus } from "@/db/schema";

/** Allowed seller-driven status transitions. Enforced on the server in the action. */
export const SELLER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["accepted", "rejected"],
  accepted: ["processing", "cancelled"],
  processing: ["completed", "cancelled"],
  completed: [],
  rejected: [],
  cancelled: [],
};

/** Statuses that give the reserved stock back to the shelf. */
export const RESTOCK_ON: OrderStatus[] = ["rejected", "cancelled"];

/** Statuses that count as "booked sales" for today's-sales and the 7-day overview. */
export const COUNTED_STATUSES: OrderStatus[] = ["pending", "accepted", "processing", "completed"];

export const ORDER_STEPS: OrderStatus[] = ["pending", "accepted", "processing", "completed"];

export const STATUS_TONE: Record<OrderStatus, "amber" | "blue" | "green" | "red" | "gray" | "violet"> = {
  pending: "amber",
  accepted: "blue",
  processing: "violet",
  completed: "green",
  rejected: "red",
  cancelled: "gray",
};
