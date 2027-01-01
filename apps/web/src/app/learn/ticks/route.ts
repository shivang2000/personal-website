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

/** Applies the change and reads the list back in one transaction. */
async function ticksAfter({ add, remove }: z.infer<typeof changeSchema>, editable: boolean) {
  if (!env.DATABASE_URL) return fail("The database for ticks isn't set up yet.", 503);
  // One connection per request: traffic is tiny, and Neon closes idle ones.
  const client = new Client({
    connectionString: env.DATABASE_URL,
    connectionTimeoutMillis: 5000,
    query_timeout: 4000,
  });
  client.on("error", () => {}); // a dropped connection also rejects the query below
  try {
    await client.connect();
    // Created here so a new database, or a preview branch of it, needs no migration step.
    await client.query("CREATE TABLE IF NOT EXISTS learn_ticks (id text PRIMARY KEY)");
    await client.query("BEGIN");
    if (add.length) {
      await client.query(
        "INSERT INTO learn_ticks SELECT DISTINCT unnest($1::text[]) ON CONFLICT DO NOTHING",
        [add],
      );
    }
    if (remove.length) await client.query("DELETE FROM learn_ticks WHERE id = ANY($1)", [remove]);
    const { rows } = await client.query<{ id: string }>("SELECT id FROM learn_ticks");
    await client.query("COMMIT");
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
