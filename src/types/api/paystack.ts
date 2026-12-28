/* A Paystack transaction as /transaction/verify returns it (https://paystack.com/docs/api) */
export interface PaystackTransaction {
  reference: string;
  status: "success" | "failed" | "abandoned" | "ongoing" | "pending" | "reversed" | string;
  amount: number; // pesewas
  currency: string;
  channel: string;
  paid_at: string | null;
  gateway_response?: string;
}
