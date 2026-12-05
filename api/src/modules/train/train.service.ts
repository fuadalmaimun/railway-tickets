import { ObjectId } from "mongodb";
import type { AuthUser } from "../../middleware/auth.ts";
import { canAccessTrain } from "./train.access.ts";
import { trainCollection, type Train } from "./train.model.ts";
import type { CreateTrainInput } from "./train.validation.ts";

export async function trainCodeExists(code: string): Promise<boolean> {
  const existing = await trainCollection.findOne(
    { code },
    { projection: { _id: 1 } }
  );

  return existing !== null;
}

export async function createTrain(
  input: CreateTrainInput,
  user: AuthUser
): Promise<Train> {
  const now = new Date();
  const userId = new ObjectId(user.id);

  const train: Train = {
    _id: new ObjectId(),
    code: input.code,
    name: input.name,
    operatorId: user.role === "operator" ? userId : null,
    createdBy: userId,
    createdAt: now,
    updatedAt: now,
  };

  await trainCollection.insertOne(train);

  return train;
}

export async function loadTrainsForUser(user: AuthUser): Promise<Train[]> {
  if (user.role === "admin") {
    return trainCollection.find({}).sort({ createdAt: -1 }).toArray();
  }

  if (!ObjectId.isValid(user.id)) {
    return [];
  }

  return trainCollection
    .find({ createdBy: new ObjectId(user.id) })
    .sort({ createdAt: -1 })
    .toArray();
}

export async function loadTrainForUser(
  id: string,
  user: AuthUser
): Promise<Train | null> {
  if (!ObjectId.isValid(id)) {
    return null;
  }

  const train = await trainCollection.findOne({ _id: new ObjectId(id) });

  if (!train) {
    return null;
  }

  return canAccessTrain(train, user) ? train : null;
}

export function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === 11000
  );
}
