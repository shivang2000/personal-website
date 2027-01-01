import { createHash, timingSafeEqual } from "node:crypto";

import { env } from "@personal-website/env/web";
import { Client } from "pg";
import { z } from "zod";

// Lives under /learn, not /api: vercel.json sends /api/* to the gateway service.
export const dynamic = "force-dynamic";

const COOKIE = "learn_key";
const YEAR = 60 * 60 * 24 * 365;
// shortcut: no attempt limit, so the passcode must be long. Add one before allowing short passcodes.
const MIN_PASSCODE = 16;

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

/** The cookie value this passcode unlocks with, or null while the passcode isn't set up. */
function expectedKey() {
  const passcode = env.LEARN_PASSCODE;
  return passcode && passcode.length >= MIN_PASSCODE ? hash(passcode) : null;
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

const hasCode = (error: unknown, ...codes: string[]) =>
  error instanceof Error && "code" in error && codes.includes(String(error.code));

/** Applies the change and returns the new list. */
async function ticksAfter({ add, remove }: z.infer<typeof changeSchema>, editable: boolean) {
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
    const apply = () => client.query<{ id: string }>(APPLY, [add, remove]);
    const { rows } = await apply().catch(async (error: unknown) => {
      if (!hasCode(error, "42P01")) throw error;
      // New database: make the table here so no migration step is needed. Two first requests
      // can collide on this, and the loser can carry on.
      await client.query("CREATE TABLE IF NOT EXISTS learn_ticks (id text PRIMARY KEY)").catch((e) => {
        if (!hasCode(e, "23505", "42P07")) throw e;
      });
      return apply();
    });
    return reply({ ticks: rows.map((row) => row.id), canEdit: editable });
  } catch (error) {
    // Only the message: the full error can carry connection details.
    console.error("learn ticks: database call failed:", error instanceof Error ? error.message : "");
    return fail("The database didn't answer.", 502);
  } finally {
    await client.end().catch(() => {});
  }
}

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
  if (!key) return fail("The passcode isn't set up yet, or is under 16 characters.", 503);
  const body = unlockSchema.safeParse(await req.json().catch(() => null));
  if (!body.success || !same(hash(body.data.passcode), key)) {
    return fail("That passcode isn't right.", 401);
  }
  return reply({ canEdit: true }, 200, {
    "set-cookie": `${COOKIE}=${key}; Path=/learn; Max-Age=${YEAR}; HttpOnly; Secure; SameSite=Strict`,
  });
}
