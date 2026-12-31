import { relations } from "drizzle-orm";
import { categories, categoryGroups, productImages, productTypes, productVariations, products, variationChoices, variationSets } from "./catalog";
import { promoCodes } from "./checkout";
import { trainingApplications, trainingCourses } from "./content";
import { orderEvents, orderItemFiles, orderItems, orders, payments } from "./orders";
import { readyItemSizes, readyItems, readySections } from "./ready";
import { cartItems, favourites, savedDesigns } from "./shopping";
import { uploads } from "./uploads";
import { accounts, sessions, users } from "./users";

export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
  accounts: many(accounts),
  orders: many(orders),
  cartItems: many(cartItems),
  favourites: many(favourites),
  savedDesigns: many(savedDesigns),
}));
export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
}));
export const accountsRelations = relations(accounts, ({ one }) => ({
  user: one(users, { fields: [accounts.userId], references: [users.id] }),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  groups: many(categoryGroups),
  types: many(productTypes),
  products: many(products),
}));
export const categoryGroupsRelations = relations(categoryGroups, ({ one, many }) => ({
  category: one(categories, { fields: [categoryGroups.categoryId], references: [categories.id] }),
  types: many(productTypes),
  products: many(products),
}));
export const productTypesRelations = relations(productTypes, ({ one, many }) => ({
  category: one(categories, { fields: [productTypes.categoryId], references: [categories.id] }),
  group: one(categoryGroups, { fields: [productTypes.groupId], references: [categoryGroups.id] }),
  products: many(products),
}));
export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, { fields: [products.categoryId], references: [categories.id] }),
  group: one(categoryGroups, { fields: [products.groupId], references: [categoryGroups.id] }),
  type: one(productTypes, { fields: [products.typeId], references: [productTypes.id] }),
  images: many(productImages),
  variations: many(productVariations),
}));
export const productImagesRelations = relations(productImages, ({ one }) => ({
  product: one(products, { fields: [productImages.productId], references: [products.id] }),
}));
export const variationSetsRelations = relations(variationSets, ({ many }) => ({
  choices: many(variationChoices),
  products: many(productVariations),
}));
export const variationChoicesRelations = relations(variationChoices, ({ one }) => ({
  set: one(variationSets, { fields: [variationChoices.setId], references: [variationSets.id] }),
}));
export const productVariationsRelations = relations(productVariations, ({ one }) => ({
  product: one(products, { fields: [productVariations.productId], references: [products.id] }),
  set: one(variationSets, { fields: [productVariations.setId], references: [variationSets.id] }),
}));

export const readyItemsRelations = relations(readyItems, ({ many, one }) => ({
  sizes: many(readyItemSizes),
  section: one(readySections, { fields: [readyItems.sectionId], references: [readySections.id] }),
}));
export const readySectionsRelations = relations(readySections, ({ many }) => ({ items: many(readyItems) }));
export const readyItemSizesRelations = relations(readyItemSizes, ({ one }) => ({
  item: one(readyItems, { fields: [readyItemSizes.itemId], references: [readyItems.id] }),
}));

export const cartItemsRelations = relations(cartItems, ({ one }) => ({
  user: one(users, { fields: [cartItems.userId], references: [users.id] }),
  product: one(products, { fields: [cartItems.productId], references: [products.id] }),
  readyItem: one(readyItems, { fields: [cartItems.readyItemId], references: [readyItems.id] }),
  readySize: one(readyItemSizes, { fields: [cartItems.readySizeId], references: [readyItemSizes.id] }),
}));
export const favouritesRelations = relations(favourites, ({ one }) => ({
  user: one(users, { fields: [favourites.userId], references: [users.id] }),
  product: one(products, { fields: [favourites.productId], references: [products.id] }),
}));
export const savedDesignsRelations = relations(savedDesigns, ({ one }) => ({
  user: one(users, { fields: [savedDesigns.userId], references: [users.id] }),
  product: one(products, { fields: [savedDesigns.productId], references: [products.id] }),
  upload: one(uploads, { fields: [savedDesigns.uploadId], references: [uploads.id] }),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  user: one(users, { fields: [orders.userId], references: [users.id] }),
  promo: one(promoCodes, { fields: [orders.promoCodeId], references: [promoCodes.id] }),
  items: many(orderItems),
  events: many(orderEvents),
  payments: many(payments),
}));
export const orderItemsRelations = relations(orderItems, ({ one, many }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
  product: one(products, { fields: [orderItems.productId], references: [products.id] }),
  readyItem: one(readyItems, { fields: [orderItems.readyItemId], references: [readyItems.id] }),
  readySize: one(readyItemSizes, { fields: [orderItems.readySizeId], references: [readyItemSizes.id] }),
  files: many(orderItemFiles),
}));
export const orderItemFilesRelations = relations(orderItemFiles, ({ one }) => ({
  item: one(orderItems, { fields: [orderItemFiles.orderItemId], references: [orderItems.id] }),
  upload: one(uploads, { fields: [orderItemFiles.uploadId], references: [uploads.id] }),
}));
export const orderEventsRelations = relations(orderEvents, ({ one }) => ({
  order: one(orders, { fields: [orderEvents.orderId], references: [orders.id] }),
}));
export const paymentsRelations = relations(payments, ({ one }) => ({
  order: one(orders, { fields: [payments.orderId], references: [orders.id] }),
}));

export const trainingCoursesRelations = relations(trainingCourses, ({ many }) => ({ applications: many(trainingApplications) }));
export const trainingApplicationsRelations = relations(trainingApplications, ({ one }) => ({
  course: one(trainingCourses, { fields: [trainingApplications.courseId], references: [trainingCourses.id] }),
}));
