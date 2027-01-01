import { pgEnum } from "drizzle-orm/pg-core";

export const userRole = pgEnum("user_role", ["customer", "staff", "owner"]);
export const publishState = pgEnum("publish_state", ["published", "draft"]);
/* types/product.ts OptionDisplay */
export const optionDisplay = pgEnum("option_display", ["swatch", "pill", "card", "shape", "material", "select"]);
/* a cart or order line is a made-to-order product or a ready-made item */
export const lineKind = pgEnum("line_kind", ["product", "ready"]);
/* types/admin.ts AdminOrderStatus, in workflow order */
export const orderStatus = pgEnum("order_status", ["new", "proof", "printing", "ready", "completed", "cancelled"]);
export const paymentStatus = pgEnum("payment_status", ["pending", "paid", "failed", "refunded"]);
/* types/checkout.ts PaymentMethod */
export const paymentMethod = pgEnum("payment_method", ["momo", "card", "cash"]);
export const paymentProvider = pgEnum("payment_provider", ["paystack", "manual"]);
export const fulfilment = pgEnum("fulfilment", ["pickup", "delivery"]);
/* types/product.ts DeliveryMethod */
export const deliveryMethod = pgEnum("delivery_method", ["pickup", "accra", "outside"]);
export const designState = pgEnum("design_state", ["draft", "approved"]);
/* every slide is a picture banner the admin uploads ("image"); the column stays so other kinds can be added later */
export const heroSlideKind = pgEnum("hero_slide_kind", ["image"]);
export const discountType = pgEnum("discount_type", ["percent", "fixed"]);
export const applicationStatus = pgEnum("application_status", ["new", "contacted", "enrolled", "declined"]);
export const messageStatus = pgEnum("message_status", ["new", "replied", "closed"]);
export const uploadKind = pgEnum("upload_kind", ["design_file", "product_image", "category_image", "slide_image", "ready_image", "deal_image", "avatar_image", "product_video"]);
