/* Row types inferred from the tables: Row = what a select returns, New = what an insert takes */
import type * as s from "@/db/schema";

export type UserRow = typeof s.users.$inferSelect;
export type NewUser = typeof s.users.$inferInsert;
export type SessionRow = typeof s.sessions.$inferSelect;
export type UploadRow = typeof s.uploads.$inferSelect;
export type NewUpload = typeof s.uploads.$inferInsert;

export type CategoryRow = typeof s.categories.$inferSelect;
export type NewCategory = typeof s.categories.$inferInsert;
export type CategoryGroupRow = typeof s.categoryGroups.$inferSelect;
export type NewCategoryGroup = typeof s.categoryGroups.$inferInsert;
export type ProductTypeRow = typeof s.productTypes.$inferSelect;
export type NewProductType = typeof s.productTypes.$inferInsert;
export type ProductRow = typeof s.products.$inferSelect;
export type NewProduct = typeof s.products.$inferInsert;
export type ProductImageRow = typeof s.productImages.$inferSelect;
export type VariationSetRow = typeof s.variationSets.$inferSelect;
export type NewVariationSet = typeof s.variationSets.$inferInsert;
export type VariationChoiceRow = typeof s.variationChoices.$inferSelect;
export type NewVariationChoice = typeof s.variationChoices.$inferInsert;

export type ReadyItemRow = typeof s.readyItems.$inferSelect;
export type NewReadyItem = typeof s.readyItems.$inferInsert;
export type ReadyItemSizeRow = typeof s.readyItemSizes.$inferSelect;
export type NewReadyItemSize = typeof s.readyItemSizes.$inferInsert;

export type CartItemRow = typeof s.cartItems.$inferSelect;
export type NewCartItem = typeof s.cartItems.$inferInsert;
export type FavouriteRow = typeof s.favourites.$inferSelect;
export type SavedDesignRow = typeof s.savedDesigns.$inferSelect;
export type NewSavedDesign = typeof s.savedDesigns.$inferInsert;

export type DeliveryOptionRow = typeof s.deliveryOptions.$inferSelect;
export type PromoCodeRow = typeof s.promoCodes.$inferSelect;
export type NewPromoCode = typeof s.promoCodes.$inferInsert;

export type OrderRow = typeof s.orders.$inferSelect;
export type NewOrder = typeof s.orders.$inferInsert;
export type OrderItemRow = typeof s.orderItems.$inferSelect;
export type NewOrderItem = typeof s.orderItems.$inferInsert;
export type OrderEventRow = typeof s.orderEvents.$inferSelect;
export type NewOrderEvent = typeof s.orderEvents.$inferInsert;
export type PaymentRow = typeof s.payments.$inferSelect;
export type NewPayment = typeof s.payments.$inferInsert;

export type HeroSlideRow = typeof s.heroSlides.$inferSelect;
export type NewHeroSlide = typeof s.heroSlides.$inferInsert;
export type PromoDealRow = typeof s.promoDeals.$inferSelect;
export type NewPromoDeal = typeof s.promoDeals.$inferInsert;
export type TrainingCourseRow = typeof s.trainingCourses.$inferSelect;
export type NewTrainingCourse = typeof s.trainingCourses.$inferInsert;
export type TrainingApplicationRow = typeof s.trainingApplications.$inferSelect;
export type ContactMessageRow = typeof s.contactMessages.$inferSelect;
export type SiteSettingRow = typeof s.siteSettings.$inferSelect;

export type OrderStatusValue = OrderRow["status"];
export type PaymentStatusValue = OrderRow["paymentStatus"];
