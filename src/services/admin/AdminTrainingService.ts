import type { TrainingSession } from "@/types/site";
import { ApiClient, apiClient, seg } from "../http/ApiClient";
import { errorManager } from "../http/errorManager";
import type { ApplicationStatus, Paged, TrainingApplication, TrainingApplicationFilter, TrainingInput } from "@/types/services";

export class AdminTrainingService {
  constructor(private readonly api: ApiClient = apiClient) {}

  /* GET /api/admin/training: every course, open or not (plain array) */
  async list(): Promise<TrainingSession[]> {
    try {
      return await this.api.get<TrainingSession[]>("/api/admin/training");
    } catch (err) {
      throw errorManager.handle(err, "AdminTrainingService.list");
    }
  }

  /* POST /api/admin/training → 201 */
  async create(input: TrainingInput): Promise<TrainingSession> {
    try {
      return await this.api.post<TrainingSession>("/api/admin/training", input);
    } catch (err) {
      throw errorManager.handle(err, "AdminTrainingService.create");
    }
  }

  /* GET /api/admin/training/[id] */
  async get(id: string): Promise<TrainingSession> {
    try {
      return await this.api.get<TrainingSession>(`/api/admin/training/${seg(id)}`);
    } catch (err) {
      throw errorManager.handle(err, "AdminTrainingService.get");
    }
  }

  /* PATCH /api/admin/training/[id]: merged over the saved course */
  async update(id: string, patch: Partial<TrainingInput>): Promise<TrainingSession> {
    try {
      return await this.api.patch<TrainingSession>(`/api/admin/training/${seg(id)}`, patch);
    } catch (err) {
      throw errorManager.handle(err, "AdminTrainingService.update");
    }
  }

  /* DELETE /api/admin/training/[id] → 204; applications stay with the copied course title */
  async remove(id: string): Promise<void> {
    try {
      await this.api.delete(`/api/admin/training/${seg(id)}`);
    } catch (err) {
      throw errorManager.handle(err, "AdminTrainingService.remove");
    }
  }

  /* GET /api/admin/training/applications?courseId=&status=&limit=&offset= → { data, page }, newest first */
  async listApplications(filter: TrainingApplicationFilter = {}): Promise<Paged<TrainingApplication>> {
    try {
      return await this.api.paged<TrainingApplication>("/api/admin/training/applications", { query: { ...filter } });
    } catch (err) {
      throw errorManager.handle(err, "AdminTrainingService.listApplications");
    }
  }

  /* PATCH /api/admin/training/applications/[id] { status }: new → contacted → enrolled | declined; 409 for a backwards move */
  async setApplicationStatus(id: string, status: ApplicationStatus): Promise<TrainingApplication> {
    try {
      return await this.api.patch<TrainingApplication>(`/api/admin/training/applications/${seg(id)}`, { status });
    } catch (err) {
      throw errorManager.handle(err, "AdminTrainingService.setApplicationStatus");
    }
  }
}
