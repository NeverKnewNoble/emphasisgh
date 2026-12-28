import { customType, timestamp } from "drizzle-orm/pg-core";

/* numeric(12,2) in the database, number in TypeScript */
export const money = customType<{ data: number; driverData: string }>({
  dataType: () => "numeric(12, 2)",
  fromDriver: (value) => Number(value),
  toDriver: (value) => value.toFixed(2),
});

export const createdAt = () => timestamp("created_at", { withTimezone: true }).defaultNow().notNull();
export const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date());
