import type { Order, OrderStatus } from "@/types/account";

/* Steps a print job goes through, in order */
export const ORDER_STEPS: OrderStatus[] = ["received", "proof", "printing", "ready", "completed"];

export function statusLabel(status: OrderStatus, fulfilment: Order["fulfilment"]) {
  switch (status) {
    case "received":
      return "Order received";
    case "proof":
      return "Proof sent";
    case "printing":
      return "Printing";
    case "ready":
      return fulfilment === "pickup" ? "Ready for pickup" : "Out for delivery";
    case "completed":
      return fulfilment === "pickup" ? "Picked up" : "Delivered";
  }
}

/* Cancelled orders count as past ones */
export const isOpenOrder = (order: Order & { cancelled?: boolean }) => order.status !== "completed" && !order.cancelled;

/* The server's total (rush fee and discount included) when there is one */
export const orderTotal = (order: Order & { total?: number }) =>
  order.total ?? order.lines.reduce((sum, l) => sum + l.total, 0) + order.delivery;
