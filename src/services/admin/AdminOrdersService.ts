import { ApiClient, apiClient, seg } from "../http/ApiClient";
import { errorManager } from "../http/errorManager";
import type { AdminOrderDto, AdminOrderFilter, AdminOrderStatusValue, ManualPaymentInput, Paged, PaymentLink } from "@/types/services";

export class AdminOrdersService {
  constructor(private readonly api: ApiClient = apiClient) {}

  /* GET /api/admin/orders?status=&payment=&q=&from=&to=&limit=&offset= */
  async list(filter: AdminOrderFilter = {}): Promise<Paged<AdminOrderDto>> {
    try {
      return await this.api.paged<AdminOrderDto>("/api/admin/orders", { query: { ...filter } });
    } catch (err) {
      throw errorManager.handle(err, "AdminOrdersService.list");
    }
  }

  /* GET /api/admin/orders/export (same filters) → CSV; saves it in the browser */
  async exportCsv(filter: Omit<AdminOrderFilter, "limit" | "offset"> = {}): Promise<void> {
    try {
      const { blob, filename } = await this.api.download("/api/admin/orders/export", { query: { ...filter } });
      const url = URL.createObjectURL(blob);
      const a = Object.assign(document.createElement("a"), { href: url, download: filename ?? "orders.csv" });
      document.body.appendChild(a);
      a.click();
      a.remove();
      /* revoke on the next tick so the download has started */
      setTimeout(() => URL.revokeObjectURL(url), 0);
    } catch (err) {
      throw errorManager.handle(err, "AdminOrdersService.exportCsv");
    }
  }

  /* GET /api/admin/orders/[number]: with files, history and payments */
  async get(number: string): Promise<AdminOrderDto> {
    try {
      return await this.api.get<AdminOrderDto>(`/api/admin/orders/${seg(number)}`);
    } catch (err) {
      throw errorManager.handle(err, "AdminOrdersService.get");
    }
  }

  /* PATCH /api/admin/orders/[number] { dueOn } ("2026-12-24"; null clears it) */
  async setDueDate(number: string, dueOn: string | null): Promise<AdminOrderDto> {
    try {
      return await this.api.patch<AdminOrderDto>(`/api/admin/orders/${seg(number)}`, { dueOn });
    } catch (err) {
      throw errorManager.handle(err, "AdminOrdersService.setDueDate");
    }
  }

  /* POST …/status { status, note? }: 409 when the move isn't allowed (message says why) */
  async changeStatus(number: string, status: AdminOrderStatusValue, note?: string): Promise<AdminOrderDto> {
    try {
      return await this.api.post<AdminOrderDto>(`/api/admin/orders/${seg(number)}/status`, { status, note });
    } catch (err) {
      throw errorManager.handle(err, "AdminOrdersService.changeStatus");
    }
  }

  /* POST …/notes { note } */
  async addNote(number: string, note: string): Promise<AdminOrderDto> {
    try {
      return await this.api.post<AdminOrderDto>(`/api/admin/orders/${seg(number)}/notes`, { note });
    } catch (err) {
      throw errorManager.handle(err, "AdminOrdersService.addNote");
    }
  }

  /* POST …/payments: "Mark as paid" and refunds; 409 if already paid or the reference is used, 422 bad refund */
  async recordPayment(number: string, input: ManualPaymentInput): Promise<AdminOrderDto> {
    try {
      return await this.api.post<AdminOrderDto>(`/api/admin/orders/${seg(number)}/payments`, input);
    } catch (err) {
      throw errorManager.handle(err, "AdminOrdersService.recordPayment");
    }
  }

  /* POST …/payment-link { email? } → { reference, authorizationUrl, whatsappUrl } */
  async createPaymentLink(number: string, email?: string): Promise<PaymentLink> {
    try {
      return await this.api.post<PaymentLink>(`/api/admin/orders/${seg(number)}/payment-link`, { email });
    } catch (err) {
      throw errorManager.handle(err, "AdminOrdersService.createPaymentLink");
    }
  }
}
