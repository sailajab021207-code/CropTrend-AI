import { compare, hash } from "bcryptjs";
import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import jwt from "jsonwebtoken";
import {
  GetCurrentUserResponse,
  LoginBody,
  LoginResponse,
  RegisterBody,
  RegisterResponse,
} from "@workspace/api-zod";
import { cropPricesTable, db, usersTable } from "@workspace/db";
import { getJwtSecret, requireAuth } from "../middlewares/auth";
import { toUser } from "../lib/croptrend";

const router: IRouter = Router();
const demoDates = [
  "2026-08-04",
  "2026-08-11",
  "2026-08-18",
  "2026-08-25",
  "2026-09-01",
  "2026-09-08",
  "2026-09-15",
  "2026-09-22",
  "2026-09-29",
  "2026-10-01",
];

const sampleCrops = [
  {
    cropName: "Tomato",
    prices: [2450, 2500, 2475, 2600, 2690, 2650, 2750, 2800, 2780, 2850],
  },
  {
    cropName: "Rice",
    prices: [3100, 3110, 3090, 3120, 3115, 3130, 3120, 3140, 3140, 3150],
  },
  {
    cropName: "Onion",
    prices: [2200, 2050, 2310, 2400, 2260, 2500, 2460, 2650, 2580, 2720],
  },
];

const demoMarkets = [
  { market: "Bowenpally", location: "Hyderabad" },
  { market: "Azadpur", location: "Delhi" },
  { market: "Kurnool", location: "Andhra Pradesh" },
];

function sampleRecordsFor(userId: number) {
  return sampleCrops.flatMap((crop, cropIndex) =>
    crop.prices.map((price, index) => ({
      userId,
      cropName: crop.cropName,
      market: demoMarkets[(index + cropIndex) % demoMarkets.length]!.market,
      location: demoMarkets[(index + cropIndex) % demoMarkets.length]!.location,
      price,
      unit: "₹/quintal",
      date: demoDates[index]!,
      isDemo: true,
    })),
  );
}

function createToken(userId: number): string {
  return jwt.sign({}, getJwtSecret(), {
    subject: String(userId),
    expiresIn: "7d",
  });
}

router.post("/auth/register", async (req, res): Promise<void> => {
  const parsed = RegisterBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input." });
    return;
  }

  const name = parsed.data.name.trim();
  const email = parsed.data.email.trim().toLowerCase();
  if (!name) {
    res.status(400).json({ error: "Name is required." });
    return;
  }

  const existing = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(eq(usersTable.email, email))
    .limit(1);
  if (existing.length > 0) {
    res.status(409).json({ error: "An account with this email already exists." });
    return;
  }

  try {
    const passwordHash = await hash(parsed.data.password, 12);
    const user = await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(usersTable)
        .values({ name, email, passwordHash })
        .returning();
      if (!created) throw new Error("Could not create account.");
      await tx.insert(cropPricesTable).values(sampleRecordsFor(created.id));
      return created;
    });

    const response = RegisterResponse.parse({
      token: createToken(user.id),
      user: toUser(user),
    });
    res.status(201).json(response);
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "23505"
    ) {
      res.status(409).json({ error: "An account with this email already exists." });
      return;
    }
    throw error;
  }
});

router.post("/auth/login", async (req, res): Promise<void> => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input." });
    return;
  }

  const email = parsed.data.email.trim().toLowerCase();
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, email))
    .limit(1);

  if (!user || !(await compare(parsed.data.password, user.passwordHash))) {
    res.status(401).json({ error: "Email or password is incorrect." });
    return;
  }

  const response = LoginResponse.parse({
    token: createToken(user.id),
    user: toUser(user),
  });
  res.json(response);
});

router.get("/auth/me", requireAuth, async (_req, res): Promise<void> => {
  const userId = Number(res.locals.userId);
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);
  if (!user) {
    res.status(401).json({ error: "Account not found." });
    return;
  }
  res.json(GetCurrentUserResponse.parse(toUser(user)));
});

export default router;
