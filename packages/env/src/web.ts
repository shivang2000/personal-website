import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
  server: {
    // For /learn. Optional so the rest of the site builds and runs without them.
    DATABASE_URL: z.string().optional(),
    LEARN_PASSCODE: z.string().optional(),
  },
  client: {
    // Optional: only needed when the gateway runs on a different origin (e.g. `bun run dev:web`).
    NEXT_PUBLIC_SERVER_URL: z.url().optional(),
  },
  runtimeEnv: {
    DATABASE_URL: process.env.DATABASE_URL,
    LEARN_PASSCODE: process.env.LEARN_PASSCODE,
    NEXT_PUBLIC_SERVER_URL: process.env.NEXT_PUBLIC_SERVER_URL,
  },
  emptyStringAsUndefined: true,
});
