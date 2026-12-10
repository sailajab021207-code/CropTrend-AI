import { createInsertSchema } from "drizzle-zod";
import { integer, numeric, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const predictionsTable = pgTable("predictions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  cropName: text("crop_name").notNull(),
  market: text("market").notNull(),
  trend: text("trend").notNull(),
  confidence: integer("confidence").notNull(),
  predictedPrice: numeric("predicted_price", {
    precision: 12,
    scale: 2,
    mode: "number",
  }).notNull(),
  timeHorizon: text("time_horizon").notNull(),
  summary: text("summary").notNull(),
  factors: text("factors").array().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertPredictionSchema = createInsertSchema(predictionsTable).omit({
  id: true,
  createdAt: true,
});

export type InsertPrediction = z.infer<typeof insertPredictionSchema>;
export type Prediction = typeof predictionsTable.$inferSelect;
