import { afterAll, beforeEach, expect, mock, test } from "bun:test";

import { createHash, createHmac } from "node:crypto";

import { Client } from "pg";

const PASSCODE = "tiny-pass";
const ID = "https://academy.claude.com/courses/claude-platform-101";

// Keep TEST_DATABASE_URL local: Bun drops parallel TLS connections, which Node (on Vercel) doesn't.
// Needs a local Postgres: `bun run db:start`, or point TEST_DATABASE_URL at a throwaway one.
// The learn_ticks table there is emptied before every test.
const url =
  process.env.TEST_DATABASE_URL ?? "postgres://postgres:password@localhost:5432/personal-website";
const db = new Client({ connectionString: url });
await db.connect();
afterAll(() => db.end());

const saved = async () =>
  (await db.query<{ id: string }>("SELECT id FROM learn_ticks")).rows.map((row) => row.id);
const seed = (id: string) => db.query("INSERT INTO learn_ticks VALUES ($1)", [id]);

const env: Record<string, string | undefined> = {};
mock.module("@personal-website/env/web", () => ({ env }));
const { GET, PATCH, POST } = await import("./route");

test("a brand-new database works with no setup step", async () => {
  await db.query("DROP TABLE learn_ticks");
  expect(await (await GET(request("GET"))).json()).toEqual({ ticks: [], canEdit: false });
});

test("the first requests to a new database can arrive together", async () => {
  await db.query("DROP TABLE learn_ticks");
  const all = await Promise.all(Array.from({ length: 8 }, () => GET(request("GET"))));
  expect(all.map((res) => res.status)).toEqual(Array(8).fill(200));
});

beforeEach(async () => {
  await db.query("CREATE TABLE IF NOT EXISTS learn_ticks (id text PRIMARY KEY)");
  await db.query("TRUNCATE learn_ticks");
  await db.query("DROP TABLE IF EXISTS learn_guesses");
  env.DATABASE_URL = url;
  env.LEARN_PASSCODE = PASSCODE;
});

const request = (method: string, body?: unknown, cookie?: string) =>
  new Request("https://site.test/learn/ticks", {
    method,
    body: typeof body === "string" ? body : JSON.stringify(body),
    headers: cookie ? { cookie } : {},
  });

async function unlock() {
  const res = await POST(request("POST", { passcode: PASSCODE }));
  return (res.headers.get("set-cookie") ?? "").split(";")[0] ?? "";
}

test("a visitor sees ticks but is told they can't edit", async () => {
  await seed(ID);
  const res = await GET(request("GET"));
  expect(await res.json()).toEqual({ ticks: [ID], canEdit: false });
  expect(res.headers.get("cache-control")).toBe("no-store");
});

test("a visitor can't change ticks, with no cookie or a made-up one", async () => {
  for (const cookie of [undefined, "learn_key=", "learn_key=nope", `learn_key=${PASSCODE}`]) {
    expect((await PATCH(request("PATCH", { add: [ID] }, cookie))).status).toBe(401);
  }
  expect(await saved()).toEqual([]);
});

test("a wrong passcode is refused and sets no cookie", async () => {
  const res = await POST(request("POST", { passcode: "wrong" }));
  expect(res.status).toBe(401);
  expect(res.headers.get("set-cookie")).toBeNull();
});

test("the right passcode sets a locked-down cookie that hides the passcode", async () => {
  const res = await POST(request("POST", { passcode: PASSCODE }));
  const cookie = res.headers.get("set-cookie") ?? "";
  expect(res.status).toBe(200);
  for (const part of ["HttpOnly", "Secure", "SameSite=Strict", "Path=/learn"]) {
    expect(cookie).toContain(part);
  }
  expect(cookie).not.toContain(PASSCODE);
});

test("the owner ticks and unticks, and repeats are harmless", async () => {
  const cookie = await unlock();
  await PATCH(request("PATCH", { add: [ID] }, cookie));
  const again = await PATCH(request("PATCH", { add: [ID] }, cookie));
  expect(await again.json()).toEqual({ ticks: [ID], canEdit: true });
  const off = await PATCH(request("PATCH", { remove: [ID] }, cookie));
  expect(await off.json()).toEqual({ ticks: [], canEdit: true });
});

test("a second device's ticks survive a change made on the first", async () => {
  const cookie = await unlock();
  await seed("build-1");
  const res = await PATCH(request("PATCH", { add: [ID] }, cookie));
  expect(((await res.json()) as { ticks: string[] }).ticks.sort()).toEqual(["build-1", ID].sort());
});

test("changing the passcode locks out devices that used the old one", async () => {
  const cookie = await unlock();
  env.LEARN_PASSCODE = "a-completely-different-one";
  expect((await PATCH(request("PATCH", { add: [ID] }, cookie))).status).toBe(401);
});

test("bad input is refused", async () => {
  const cookie = await unlock();
  for (const body of ["not json", {}, { add: [1] }, { add: ["x".repeat(301)] }]) {
    expect((await PATCH(request("PATCH", body, cookie))).status).toBe(400);
  }
  expect(await saved()).toEqual([]);
});

test("a database failure is reported, never shown as an empty list", async () => {
  const down = "postgres://nobody:secret@127.0.0.1:1/none";
  env.DATABASE_URL = down;
  const cookie = `learn_key=${createHmac("sha256", down).update(PASSCODE).digest("hex")}`;
  expect((await GET(request("GET"))).status).toBe(502);
  expect((await PATCH(request("PATCH", { add: [ID] }, cookie))).status).toBe(502);
});

test("guessing stops after 10 tries, even with the right passcode or all at once", async () => {
  const guess = (passcode: string) => POST(request("POST", { passcode }));
  const burst = await Promise.all(Array.from({ length: 15 }, () => guess("wrong")));
  expect(burst.filter((res) => res.status === 401)).toHaveLength(10);
  expect(burst.filter((res) => res.status === 429)).toHaveLength(5);
  expect((await guess(PASSCODE)).status).toBe(429);

  await db.query("UPDATE learn_guesses SET since = since - interval '61 minutes'");
  expect((await guess(PASSCODE)).status).toBe(200);
});

test("unlocked devices keep working while guesses are blocked", async () => {
  const cookie = await unlock();
  for (let i = 0; i < 11; i++) await POST(request("POST", { passcode: "wrong" }));
  expect((await PATCH(request("PATCH", { add: [ID] }, cookie))).status).toBe(200);
});

test("unlocking clears earlier wrong guesses", async () => {
  for (let round = 0; round < 3; round++) {
    for (let i = 0; i < 5; i++) await POST(request("POST", { passcode: "wrong" }));
    expect(await unlock()).toContain("learn_key=");
  }
});

test("the right passcode still unlocks when clearing the count fails", async () => {
  await POST(request("POST", { passcode: "wrong" }));
  await db.query(`CREATE OR REPLACE FUNCTION pg_temp.refuse() RETURNS trigger LANGUAGE plpgsql
    AS $$ BEGIN RAISE EXCEPTION 'refused'; END $$`);
  await db.query(`CREATE TRIGGER refuse BEFORE DELETE ON learn_guesses
    FOR EACH ROW EXECUTE FUNCTION pg_temp.refuse()`);
  expect(await unlock()).toContain("learn_key=");
});

test("the cookie can't be worked out from the passcode alone", async () => {
  const forged = createHash("sha256").update(PASSCODE).digest("hex");
  expect((await PATCH(request("PATCH", { add: [ID] }, `learn_key=${forged}`))).status).toBe(401);
  expect(await unlock()).not.toContain(forged);
});

test("no guess is checked while the database can't count it", async () => {
  env.DATABASE_URL = "postgres://nobody:secret@127.0.0.1:1/none";
  expect((await POST(request("POST", { passcode: PASSCODE }))).status).toBe(502);
});

test("missing setup keeps editing closed", async () => {
  env.LEARN_PASSCODE = undefined;
  expect((await POST(request("POST", { passcode: "" }))).status).toBe(503);
  expect((await PATCH(request("PATCH", { add: [ID] }))).status).toBe(401);
  env.DATABASE_URL = undefined;
  expect((await GET(request("GET"))).status).toBe(503);
});
