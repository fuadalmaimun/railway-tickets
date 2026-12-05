import { ObjectId } from "mongodb";
import type { AuthUser } from "../../middleware/auth.ts";

export type TrainOwnership = {
  /** Legacy trains may predate this field. */
  createdBy?: ObjectId | string | null;
};

/**
 * Operators may only access trains they created; admins may access any train.
 * The session user id is a 24-hex ObjectId string (see web/lib/auth.ts).
 */
export function canAccessTrain(
  train: TrainOwnership,
  user: AuthUser
): boolean {
  if (user.role === "admin") {
    return true;
  }

  if (user.role !== "operator" || !ObjectId.isValid(user.id)) {
    return false;
  }

  return Boolean(train.createdBy) && String(train.createdBy) === user.id;
}
