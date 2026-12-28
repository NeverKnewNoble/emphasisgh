import { apiClient, type ApiClient } from "./http/ApiClient";
import { errorManager } from "./http/errorManager";
import type { ContactInput, TrainingApplicationInput } from "@/types/services";

export class FormsService {
  constructor(private readonly api: ApiClient = apiClient) {}

  /* POST /api/contact → 201 { id }; then open WhatsApp as today */
  async sendContact(input: ContactInput): Promise<{ id: string }> {
    try {
      return await this.api.post<{ id: string }>("/api/contact", input);
    } catch (err) {
      throw errorManager.handle(err, "FormsService.sendContact");
    }
  }

  /* POST /api/training/applications → 201 { id }; 404 unknown course; 422 fields.courseId if the course is closed or full */
  async applyForTraining(input: TrainingApplicationInput): Promise<{ id: string }> {
    try {
      return await this.api.post<{ id: string }>("/api/training/applications", input);
    } catch (err) {
      throw errorManager.handle(err, "FormsService.applyForTraining");
    }
  }
}
