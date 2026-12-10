import { and, asc, desc, eq } from "drizzle-orm";
import { GoogleGenAI, Type } from "@google/genai";
import { Router, type IRouter } from "express";
import { z } from "zod";
import {
  CreatePredictionBody,
  CreatePredictionResponse,
  GetPredictionsResponse,
} from "@workspace/api-zod";
import { cropPricesTable, db, predictionsTable } from "@workspace/db";
import { requireAuth } from "../middlewares/auth";
import { currentUserId, toPrediction } from "../lib/croptrend";

const router: IRouter = Router();
router.use(requireAuth);

const ModelPredictionSchema = z.object({
  trend: z.enum(["Rising", "Falling", "Stable"]),
  confidence: z.number().int().min(0).max(100),
  predictedPrice: z.number().finite().nonnegative(),
  timeHorizon: z.literal("Short-term"),
  summary: z.string().min(1).max(600),
  factors: z.array(z.string().min(1).max(160)).min(1).max(6),
});

const model = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY ?? "",
});

router.get("/predictions", async (_req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(predictionsTable)
    .where(eq(predictionsTable.userId, currentUserId(res.locals.userId)))
    .orderBy(desc(predictionsTable.createdAt));
  res.json(GetPredictionsResponse.parse(rows.map(toPrediction)));
});

router.post("/predictions", async (req, res): Promise<void> => {
  const parsed = CreatePredictionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Choose a valid crop and market." });
    return;
  }
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({ error: "Forecasting is not configured yet." });
    return;
  }

  const userId = currentUserId(res.locals.userId);
  const history = await db
    .select({
      date: cropPricesTable.date,
      price: cropPricesTable.price,
      unit: cropPricesTable.unit,
    })
    .from(cropPricesTable)
    .where(
      and(
        eq(cropPricesTable.userId, userId),
        eq(cropPricesTable.cropName, parsed.data.cropName),
        eq(cropPricesTable.market, parsed.data.market),
      ),
    )
    .orderBy(asc(cropPricesTable.date));

  if (history.length < 2) {
    res.status(400).json({
      error: "Add at least two historical price records for this crop and market before forecasting.",
    });
    return;
  }

  try {
    const response = await model.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            {
              text: JSON.stringify({
                crop: parsed.data.cropName,
                market: parsed.data.market,
                history: history.slice(-30),
                instruction:
                  "Estimate a cautious short-term price trend from this history. Return a possible price in the same unit. This is an estimate, not a guarantee.",
              }),
            },
          ],
        },
      ],
      config: {
        systemInstruction:
          "You are an agricultural market trend assistant. Analyze historical crop price data and estimate the likely short-term price trend. Do not claim certainty. Return only valid JSON matching the required schema.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            trend: { type: Type.STRING, enum: ["Rising", "Falling", "Stable"] },
            confidence: { type: Type.INTEGER },
            predictedPrice: { type: Type.NUMBER },
            timeHorizon: { type: Type.STRING, enum: ["Short-term"] },
            summary: { type: Type.STRING },
            factors: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: [
            "trend",
            "confidence",
            "predictedPrice",
            "timeHorizon",
            "summary",
            "factors",
          ],
        },
      },
    });

    const generated = ModelPredictionSchema.parse(
      JSON.parse(response.text ?? ""),
    );
    const [saved] = await db
      .insert(predictionsTable)
      .values({
        userId,
        cropName: parsed.data.cropName,
        market: parsed.data.market,
        ...generated,
      })
      .returning();

    if (!saved) {
      res.status(500).json({ error: "Could not save the forecast." });
      return;
    }
    res.status(201).json(CreatePredictionResponse.parse(toPrediction(saved)));
  } catch (error) {
    req.log.error({ err: error }, "Gemini forecast failed");
    res.status(502).json({
      error: "Could not generate a forecast right now. Please try again.",
    });
  }
});

export default router;
