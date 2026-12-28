import { ApiClient, apiClient, seg } from "../http/ApiClient";
import { errorManager } from "../http/errorManager";
import type { ContactMessage, MessageFilter, MessageStatus, Paged } from "@/types/services";

export class AdminMessagesService {
  constructor(private readonly api: ApiClient = apiClient) {}

  /* GET /api/admin/messages?status=&limit=&offset= → { data, page }, newest first */
  async list(filter: MessageFilter = {}): Promise<Paged<ContactMessage>> {
    try {
      return await this.api.paged<ContactMessage>("/api/admin/messages", { query: { ...filter } });
    } catch (err) {
      throw errorManager.handle(err, "AdminMessagesService.list");
    }
  }

  /* PATCH /api/admin/messages/[id] { status: "new" | "replied" | "closed" } */
  async setStatus(id: string, status: MessageStatus): Promise<ContactMessage> {
    try {
      return await this.api.patch<ContactMessage>(`/api/admin/messages/${seg(id)}`, { status });
    } catch (err) {
      throw errorManager.handle(err, "AdminMessagesService.setStatus");
    }
  }
}
