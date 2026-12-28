import type { HeroSlide } from "@/types/home";
import type { ApiClient } from "../http/ApiClient";
import type { HeroSlideInput } from "@/types/services";
import { OrderedCollectionService } from "./OrderedCollectionService";

/* /api/admin/hero-slides: the home page banners (pictures uploaded by the admin) */
export class AdminHeroSlidesService extends OrderedCollectionService<HeroSlide, HeroSlideInput> {
  constructor(api?: ApiClient) {
    super("/api/admin/hero-slides", "AdminHeroSlidesService", api);
  }
}
