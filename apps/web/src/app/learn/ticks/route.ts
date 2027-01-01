import { createHash, createHmac, timingSafeEqual } from "node:crypto";

import { env } from "@personal-website/env/web";
import { Client } from "pg";
import { z } from "zod";

// Lives under /learn, not /api: vercel.json sends /api/* to the gateway service.
export const dynamic = "force-dynamic";

const COOKIE = "learn_key";
const YEAR = 60 * 60 * 24 * 365;
const MIN_PASSCODE = 8;
// Shared by everyone, so switching IP addresses doesn't buy more guesses. Someone can use them up
// and delay unlocking a new device, but devices already unlocked aren't affected.
const GUESSES_PER_HOUR = 10;

const ids = z.array(z.string().min(1).max(300)).max(200).default([]);
const changeSchema = z
  .object({ add: ids, remove: ids })
  .refine((c) => c.add.length + c.remove.length > 0);
const unlockSchema = z.object({ passcode: z.string().max(200) });

const hash = (value: string) => createHash("sha256").update(value).digest("hex");
const same = (a: string, b: string) => timingSafeEqual(Buffer.from(hash(a)), Buffer.from(hash(b)));

const reply = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { "cache-control": "no-store", ...headers } });
const fail = (error: string, status: number) => reply({ error }, status);

/**
 * The cookie value that unlocks editing, or null while setup is incomplete. It is keyed with
 * DATABASE_URL, which holds a strong secret: a plain hash of a short passcode could be guessed
 * through the cookie, skipping the guess limit.
 */
function expectedKey() {
  const { DATABASE_URL: secret, LEARN_PASSCODE: passcode } = env;
  if (!secret || !passcode || passcode.length < MIN_PASSCODE) return null;
  return createHmac("sha256", secret).update(passcode).digest("hex");
}

function canEdit(req: Request) {
  const key = expectedKey();
  const sent = req.headers.get("cookie")?.match(/(?:^|;\s*)learn_key=([^;]*)/)?.[1];
  return Boolean(key && sent && same(sent, key));
}

// One statement, so it is atomic and costs a single round trip. The final SELECT can't see
// the writes beside it, so it works out the new list from $1 and $2 itself.
const APPLY = `
  WITH gone AS (DELETE FROM learn_ticks WHERE id = ANY($2::text[])),
  added AS (INSERT INTO learn_ticks SELECT DISTINCT unnest($1::text[]) ON CONFLICT DO NOTHING)
  SELECT id FROM learn_ticks WHERE id <> ALL($2::text[])
  UNION SELECT unnest($1::text[])`;

// Counts the guess and returns the total in one statement, so parallel guesses can't slip past.
const COUNT_GUESS = `
  INSERT INTO learn_guesses AS g VALUES (1, 1, now())
  ON CONFLICT (id) DO UPDATE SET
    n = CASE WHEN g.since < now() - interval '1 hour' THEN 1 ELSE g.n + 1 END,
    since = CASE WHEN g.since < now() - interval '1 hour' THEN now() ELSE g.since END
  RETURNING n`;

// The lock makes simultaneous first requests to a new database take turns.
const CREATE_TABLES = `
  SELECT pg_advisory_xact_lock(hashtext('learn'));
  CREATE TABLE IF NOT EXISTS learn_ticks (id text PRIMARY KEY);
  CREATE TABLE IF NOT EXISTS learn_guesses (id int PRIMARY KEY, n int NOT NULL, since timestamptz NOT NULL)`;

/** Runs the work on one connection, turning any database trouble into an error reply. */
async function withDatabase(work: (client: Client) => Promise<Response>) {
  if (!env.DATABASE_URL) return fail("The database for ticks isn't set up yet.", 503);
  // One connection per request: traffic is tiny, and Neon closes idle ones.
  const client = new Client({
    connectionString: env.DATABASE_URL,
    // Room for Neon to wake from idle, while still answering before the page gives up at 15s.
    connectionTimeoutMillis: 8000,
    query_timeout: 5000,
  });
  client.on("error", () => {}); // a dropped connection also rejects the query below
  try {
    await client.connect();
    return await work(client).catch(async (error: unknown) => {
      // 42P01 is a missing table: make them here so a new database needs no migration step.
      if (!(error instanceof Error && "code" in error && error.code === "42P01")) throw error;
      await client.query(CREATE_TABLES);
      return work(client);
    });
  } catch (error) {
    // Only the message: the full error can carry connection details.
    console.error("learn ticks: database call failed:", error instanceof Error ? error.message : "");
    return fail("The database didn't answer.", 502);
  } finally {
    await client.end().catch(() => {});
  }
}

/** Applies the change and returns the new list. */
const ticksAfter = ({ add, remove }: z.infer<typeof changeSchema>, editable: boolean) =>
  withDatabase(async (client) => {
    const { rows } = await client.query<{ id: string }>(APPLY, [add, remove]);
    return reply({ ticks: rows.map((row) => row.id), canEdit: editable });
  });

export function GET(req: Request) {
  return ticksAfter({ add: [], remove: [] }, canEdit(req));
}

export async function PATCH(req: Request) {
  if (!canEdit(req)) return fail("Enter the passcode to make changes.", 401);
  const change = changeSchema.safeParse(await req.json().catch(() => null));
  if (!change.success) return fail("That change wasn't valid.", 400);
  return ticksAfter(change.data, true);
}

export async function POST(req: Request) {
  const key = expectedKey();
  const passcode = env.LEARN_PASSCODE;
  if (!key || !passcode) return fail("The passcode or database isn't set up yet.", 503);
  const body = unlockSchema.safeParse(await req.json().catch(() => null));
  if (!body.success) return fail("That passcode isn't right.", 401);
  return withDatabase(async (client) => {
    const { rows } = await client.query<{ n: number }>(COUNT_GUESS);
    if ((rows[0]?.n ?? Infinity) > GUESSES_PER_HOUR) {
      return fail("Too many wrong passcodes. Try again in an hour.", 429);
    }
    if (!same(body.data.passcode, passcode)) return fail("That passcode isn't right.", 401);
    // Best effort: a failed cleanup mustn't refuse the right passcode.
    await client.query("DELETE FROM learn_guesses").catch(() => {});
    return reply({ canEdit: true }, 200, {
      "set-cookie": `${COOKIE}=${key}; Path=/learn; Max-Age=${YEAR}; HttpOnly; Secure; SameSite=Strict`,
    });
  });
}
