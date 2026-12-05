import "dotenv/config";
import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import { after, before, beforeEach, test } from "node:test";
import type { Db } from "mongodb";

const operatorA = "64b0000000000000000000a1";
const operatorB = "64b0000000000000000000b1";
const adminId = "64b0000000000000000000c1";
const passengerId = "64b0000000000000000000d1";

const sessions: Record<string, { id: string; role: string }> = {
  opA: { id: operatorA, role: "operator" },
  opB: { id: operatorB, role: "operator" },
  admin: { id: adminId, role: "admin" },
  passenger: { id: passengerId, role: "passenger" },
};

let authServer: Server;
let apiServer: Server;
let apiBase = "";
let db: Db;
let disconnect: () => Promise<void>;

type ApiResponse = { status: number; body: unknown };

type ApiOptions = {
  method?: string;
  cookie?: keyof typeof sessions;
  body?: unknown;
  raw?: string;
};

async function api(path: string, options: ApiOptions = {}): Promise<ApiResponse> {
  const headers: Record<string, string> = {};
  let body: string | undefined;

  if (options.cookie) {
    headers.cookie = `better-auth.session_token=${options.cookie}`;
  }

  if (options.raw !== undefined) {
    headers["content-type"] = "application/json";
    body = options.raw;
  } else if (options.body !== undefined) {
    headers["content-type"] = "application/json";
    body = JSON.stringify(options.body);
  }

  const response = await fetch(`${apiBase}${path}`, {
    method: options.method ?? "GET",
    headers,
    body,
  });

  const json = await response.json().catch(() => null);

  return {
    status: response.status,
    body: json,
  };
}

before(async () => {
  authServer = createServer((request, response) => {
    const cookie = request.headers.cookie ?? "";
    const match = /(?:^|;\s*)better-auth\.session_token=([^;]+)/.exec(cookie);
    const session = match ? sessions[match[1]] : undefined;

    response.setHeader("content-type", "application/json");
    response.end(
      JSON.stringify(
        session
          ? {
              session: { id: "test-session" },
              user: {
                ...session,
                email: `${session.role}@example.com`,
                name: session.role,
              },
            }
          : null
      )
    );
  });

  await new Promise<void>((resolve) =>
    authServer.listen(0, "127.0.0.1", resolve)
  );

  const authAddress = authServer.address();
  const authPort =
    typeof authAddress === "object" && authAddress ? authAddress.port : 0;

  process.env.WEB_ORIGIN = `http://127.0.0.1:${authPort}`;
  process.env.MONGODB_DB = `rte_test_${Date.now()}`;

  const { default: app } = await import("../src/app.ts");
  const dbModule = await import("../src/config/db.ts");

  await dbModule.connectToMongoDB();
  db = dbModule.db;
  disconnect = dbModule.disconnectFromMongodb;

  await db.collection("trains").createIndex({ code: 1 }, { unique: true });

  apiServer = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve, reject) => {
    apiServer.once("listening", resolve);
    apiServer.once("error", reject);
  });

  const apiAddress = apiServer.address();
  const apiPort =
    typeof apiAddress === "object" && apiAddress ? apiAddress.port : 0;
  apiBase = `http://127.0.0.1:${apiPort}/api/v1`;
});

beforeEach(async () => {
  await db.collection("trains").deleteMany({});
});

after(async () => {
  apiServer?.closeAllConnections();
  if (apiServer) {
    await new Promise<void>((resolve) => apiServer.close(() => resolve()));
  }
  await db?.dropDatabase();
  await disconnect?.();
  authServer?.closeAllConnections();
  if (authServer) {
    await new Promise<void>((resolve) => authServer.close(() => resolve()));
  }
});

test("rejects an unauthenticated request", async () => {
  const response = await api("/trains");
  assert.equal(response.status, 401);
});

test("rejects a passenger", async () => {
  const response = await api("/trains", {
    method: "POST",
    cookie: "passenger",
    body: { code: "P-1", name: "Passenger Train" },
  });
  assert.equal(response.status, 403);
});

test("operator creates a train owned by the caller", async () => {
  const response = await api("/trains", {
    method: "POST",
    cookie: "opA",
    body: { code: "TR-1", name: "Sundarban Express" },
  });

  assert.equal(response.status, 201);
  const train = (response.body as { data: Record<string, unknown> }).data;
  assert.equal(train.code, "TR-1");
  assert.equal(train.name, "Sundarban Express");
  assert.equal(train.createdBy, operatorA);
  assert.equal(train.operatorId, operatorA);
});

test("rejects client-supplied ownership fields", async () => {
  const response = await api("/trains", {
    method: "POST",
    cookie: "opA",
    body: {
      code: "TR-2",
      name: "Owned Train",
      createdBy: operatorB,
      operatorId: operatorB,
    },
  });

  assert.equal(response.status, 400);
  assert.deepEqual(response.body, {
    error: {
      code: "VALIDATION_ERROR",
      message: "Unknown field(s): createdBy, operatorId.",
    },
  });
});

test("rejects a duplicate code", async () => {
  const first = await api("/trains", {
    method: "POST",
    cookie: "opA",
    body: { code: "TR-3", name: "First" },
  });
  assert.equal(first.status, 201);

  const second = await api("/trains", {
    method: "POST",
    cookie: "opB",
    body: { code: "TR-3", name: "Second" },
  });
  assert.equal(second.status, 409);
  assert.deepEqual(second.body, {
    error: {
      code: "DUPLICATE_REQUEST",
      message: "A train with this code already exists.",
    },
  });
});

test("operators list only their own trains; admin lists all", async () => {
  await api("/trains", {
    method: "POST",
    cookie: "opA",
    body: { code: "A-1", name: "A Train" },
  });
  await api("/trains", {
    method: "POST",
    cookie: "opB",
    body: { code: "B-1", name: "B Train" },
  });

  const own = await api("/trains", { cookie: "opA" });
  assert.equal(own.status, 200);
  const ownTrains = (own.body as { data: { code: string }[] }).data;
  assert.deepEqual(
    ownTrains.map((train) => train.code),
    ["A-1"]
  );

  const all = await api("/trains", { cookie: "admin" });
  assert.equal(all.status, 200);
  assert.equal((all.body as { data: unknown[] }).data.length, 2);
});

test("operators read only their own train by id", async () => {
  const created = await api("/trains", {
    method: "POST",
    cookie: "opA",
    body: { code: "A-2", name: "A Train" },
  });
  const id = (created.body as { data: { _id: string } }).data._id;

  const owner = await api(`/trains/${id}`, { cookie: "opA" });
  assert.equal(owner.status, 200);

  const other = await api(`/trains/${id}`, { cookie: "opB" });
  assert.equal(other.status, 404);

  const invalid = await api("/trains/not-an-id", { cookie: "opA" });
  assert.equal(invalid.status, 400);
});

test("admin creates an unassigned train", async () => {
  const response = await api("/trains", {
    method: "POST",
    cookie: "admin",
    body: { code: "ADM-1", name: "Admin Train" },
  });

  assert.equal(response.status, 201);
  const train = (response.body as { data: Record<string, unknown> }).data;
  assert.equal(train.createdBy, adminId);
  assert.equal(train.operatorId, null);
});

test("rejects malformed JSON", async () => {
  const response = await api("/trains", {
    method: "POST",
    cookie: "opA",
    raw: "{not json",
  });

  assert.equal(response.status, 400);
  assert.deepEqual(response.body, {
    error: {
      code: "INVALID_JSON",
      message: "Request body must be valid JSON.",
    },
  });
});
