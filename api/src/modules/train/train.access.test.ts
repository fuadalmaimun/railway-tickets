import assert from "node:assert/strict";
import { test } from "node:test";
import { ObjectId } from "mongodb";

import type { AuthUser } from "../../middleware/auth.ts";
import { canAccessTrain } from "./train.access.ts";

const ownerId = new ObjectId("64b000000000000000000001");
const otherId = new ObjectId("64b000000000000000000002");

function user(id: string, role: AuthUser["role"]): AuthUser {
  return { id, role, email: `${role}@example.com`, name: role };
}

const train = { createdBy: ownerId };

test("admin can access any train", () => {
  assert.equal(
    canAccessTrain(train, user(otherId.toHexString(), "admin")),
    true
  );
});

test("operator can access a train they created", () => {
  assert.equal(
    canAccessTrain(train, user(ownerId.toHexString(), "operator")),
    true
  );
});

test("operator cannot access another operator's train", () => {
  assert.equal(
    canAccessTrain(train, user(otherId.toHexString(), "operator")),
    false
  );
});

test("passenger cannot access a train even if the id matches", () => {
  assert.equal(
    canAccessTrain(train, user(ownerId.toHexString(), "passenger")),
    false
  );
});

test("operator with a malformed user id is denied", () => {
  assert.equal(canAccessTrain(train, user("not-an-object-id", "operator")), false);
});

test("operator is denied a legacy train without createdBy", () => {
  assert.equal(
    canAccessTrain({}, user(ownerId.toHexString(), "operator")),
    false
  );
});
