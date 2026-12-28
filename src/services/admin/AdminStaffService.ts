import { ApiClient, apiClient, seg } from "../http/ApiClient";
import { errorManager } from "../http/errorManager";
import type { StaffAccount, StaffInviteInput, StaffUpdateInput } from "@/types/services";

/* Owner only: a staff session gets 403 */
export class AdminStaffService {
  constructor(private readonly api: ApiClient = apiClient) {}

  /* GET /api/admin/staff: staff and owner accounts (plain array) */
  async list(): Promise<StaffAccount[]> {
    try {
      return await this.api.get<StaffAccount[]>("/api/admin/staff");
    } catch (err) {
      throw errorManager.handle(err, "AdminStaffService.list");
    }
  }

  /* POST /api/admin/staff { name, email, role } → 201; a set-password email is sent; 409 { email } if taken */
  async invite(input: StaffInviteInput): Promise<StaffAccount> {
    try {
      return await this.api.post<StaffAccount>("/api/admin/staff", input);
    } catch (err) {
      throw errorManager.handle(err, "AdminStaffService.invite");
    }
  }

  /* PATCH /api/admin/staff/[id] { name?, role?, disabled? }: 422 for self-demotion/disabling or the last owner; disabling ends their sessions */
  async update(id: string, patch: StaffUpdateInput): Promise<StaffAccount> {
    try {
      return await this.api.patch<StaffAccount>(`/api/admin/staff/${seg(id)}`, patch);
    } catch (err) {
      throw errorManager.handle(err, "AdminStaffService.update");
    }
  }
}
