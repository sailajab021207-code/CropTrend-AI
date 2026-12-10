import { and, asc, count, eq, max, sql } from "drizzle-orm";
import { Router, type IRouter } from "express";
import {
  CreatePriceBody,
  CreatePriceResponse,
  DeletePriceParams,
  GetDashboardSummaryResponse,
  GetPricesQueryParams,
  GetPricesResponse,
  UpdatePriceBody,
  UpdatePriceParams,
  UpdatePriceResponse,
} from "@workspace/api-zod";
import { cropPricesTable, db } from "@workspace/db";
import { requireAuth } from "../middlewares/auth";
import { currentUserId, toCropPrice } from "../lib/croptrend";

const router: IRouter = Router();
router.use(requireAuth);

router.get("/prices", async (req, res): Promise<void> => {
  const parsed = GetPricesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid price filters." });
    return;
  }

  const userId = currentUserId(res.locals.userId);
  const filters = [eq(cropPricesTable.userId, userId)];
  if (parsed.data.cropName) {
    filters.push(eq(cropPricesTable.cropName, parsed.data.cropName));
  }
  if (parsed.data.market) {
    filters.push(eq(cropPricesTable.market, parsed.data.market));
  }

  const rows = await db
    .select()
    .from(cropPricesTable)
    .where(and(...filters))
    .orderBy(asc(cropPricesTable.date), asc(cropPricesTable.id));
  res.json(GetPricesResponse.parse(rows.map(toCropPrice)));
});

router.post("/prices", async (req, res): Promise<void> => {
  const parsed = CreatePriceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid price record." });
    return;
  }

  const [created] = await db
    .insert(cropPricesTable)
    .values({
      ...parsed.data,
      userId: currentUserId(res.locals.userId),
      cropName: parsed.data.cropName.trim(),
      market: parsed.data.market.trim(),
      location: parsed.data.location.trim(),
      unit: parsed.data.unit.trim(),
      date: parsed.data.date.toISOString().slice(0, 10),
    })
    .returning();

  if (!created) {
    res.status(500).json({ error: "Could not save the price record." });
    return;
  }
  res.status(201).json(CreatePriceResponse.parse(toCropPrice(created)));
});

router.put("/prices/:id", async (req, res): Promise<void> => {
  const params = UpdatePriceParams.safeParse(req.params);
  const parsed = UpdatePriceBody.safeParse(req.body);
  if (!params.success || !parsed.success) {
    res.status(400).json({ error: "Invalid price record." });
    return;
  }

  const [updated] = await db
    .update(cropPricesTable)
    .set({
      ...parsed.data,
      cropName: parsed.data.cropName.trim(),
      market: parsed.data.market.trim(),
      location: parsed.data.location.trim(),
      unit: parsed.data.unit.trim(),
      date: parsed.data.date.toISOString().slice(0, 10),
    })
    .where(
      and(
        eq(cropPricesTable.id, params.data.id),
        eq(cropPricesTable.userId, currentUserId(res.locals.userId)),
      ),
    )
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Price record not found." });
    return;
  }
  res.json(UpdatePriceResponse.parse(toCropPrice(updated)));
});

router.delete("/prices/:id", async (req, res): Promise<void> => {
  const params = DeletePriceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid price record id." });
    return;
  }

  const [deleted] = await db
    .delete(cropPricesTable)
    .where(
      and(
        eq(cropPricesTable.id, params.data.id),
        eq(cropPricesTable.userId, currentUserId(res.locals.userId)),
      ),
    )
    .returning({ id: cropPricesTable.id });

  if (!deleted) {
    res.status(404).json({ error: "Price record not found." });
    return;
  }
  res.sendStatus(204);
});

router.get("/dashboard/summary", async (_req, res): Promise<void> => {
  const userId = currentUserId(res.locals.userId);
  const [summary] = await db
    .select({
      totalRecords: count(cropPricesTable.id),
      activeCrops: sql<number>`count(distinct ${cropPricesTable.cropName})::int`,
      markets: sql<number>`count(distinct ${cropPricesTable.market})::int`,
      averagePrice: sql<number | null>`avg(${cropPricesTable.price})`,
      latestRecordDate: max(cropPricesTable.date),
    })
    .from(cropPricesTable)
    .where(eq(cropPricesTable.userId, userId));

  res.json(
    GetDashboardSummaryResponse.parse({
      totalRecords: Number(summary?.totalRecords ?? 0),
      activeCrops: Number(summary?.activeCrops ?? 0),
      markets: Number(summary?.markets ?? 0),
      averagePrice:
        summary?.averagePrice === null || summary?.averagePrice === undefined
          ? null
          : Number(summary.averagePrice),
      latestRecordDate: summary?.latestRecordDate ?? null,
    }),
  );
});

export default router;
