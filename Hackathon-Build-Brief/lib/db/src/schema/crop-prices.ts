import { createInsertSchema } from "drizzle-zod";
import { date, integer, numeric, pgTable, serial, text, timestamp, boolean } from "drizzle-orm/pg-core";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const cropPricesTable = pgTable("crop_prices", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  cropName: text("crop_name").notNull(),
  market: text("market").notNull(),
  location: text("location").notNull(),
  price: numeric("price", { precision: 12, scale: 2, mode: "number" }).notNull(),
  unit: text("unit").notNull(),
  date: date("date", { mode: "string" }).notNull(),
  isDemo: boolean("is_demo").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const insertCropPriceSchema = createInsertSchema(cropPricesTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertCropPrice = z.infer<typeof insertCropPriceSchema>;
export type CropPrice = typeof cropPricesTable.$inferSelect;
