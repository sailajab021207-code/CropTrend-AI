import type { CropPrice, Prediction } from "@workspace/db";

export function toUser(user: {
  id: number;
  name: string;
  email: string;
  createdAt: Date;
}) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt.toISOString(),
  };
}

export function toCropPrice(price: CropPrice) {
  return {
    ...price,
    createdAt: price.createdAt.toISOString(),
    updatedAt: price.updatedAt.toISOString(),
  };
}

export function toPrediction(prediction: Prediction) {
  return {
    ...prediction,
    createdAt: prediction.createdAt.toISOString(),
  };
}

export function currentUserId(value: unknown): number {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new Error("Authenticated user id is missing.");
  }
  return id;
}
