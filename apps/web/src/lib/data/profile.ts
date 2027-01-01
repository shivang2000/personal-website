// ═══════════════════════════════════════════════════════════════
// Canonical portfolio content: every design variant reads from here.
//
// Every number has a recorded source. Don't add one without it.
// Keep confidential work anonymous: no names, links or dates.
// ═══════════════════════════════════════════════════════════════

export const person = {
  name: "Shivang Chheda",
  role: "Product Engineer",
  // One line anyone can repeat.
  pitch: "I turn vague problems into working product — UI, backend, payments, infra — and then I run it in production.",
  intro:
    "Full-stack engineer with 4+ years at product startups, working directly with founders and product teams to scope the problem, connect the systems and ship the fix. Lately I've worked across the whole of an AI-native travel platform: search and booking inside AI assistants, a Python payments backend, React and React Native front ends, AWS. Coding agents write most of the code. I set the brief, make the risk calls and decide what goes to production.",
  location: "India · overlaps US and EU hours",
  availability: "Working with US teams, remote since 2024.",
  email: "shivangchheda@gmail.com",
  links: {
    github: "https://github.com/shivang2000",
    linkedin: "https://www.linkedin.com/in/shivang-chheda-83400415a/",
    resume: "/resume.pdf",
    calendly: "https://calendly.com/shivangchheda/15min",
  },
} as const;

/**
 * Headline proof. Short value, short label.
 * `ref` points at the case study slug or role company that tells the story.
 */
export const proof = [
  { value: "13", unit: "days", label: "from a founder's brief to a live connector for Claude and ChatGPT", ref: { kind: "case", id: "ai-assistant-booking" } },
  { value: "$100K", unit: "ARR", label: "enterprise client I helped win with a module I owned", ref: { kind: "role", id: "FactWise" } },
  { value: "27", unit: "tickets", label: "picked up by an agent pipeline I built, with my approval before every merge", ref: { kind: "case", id: "trestle-agents" } },
  { value: "0", unit: "errors", label: "during a live production cutover off Kubernetes", ref: { kind: "case", id: "kubernetes-exit" } },
  { value: "~40%", unit: "", label: "cut in AWS spend, from $500 to $298 a month", ref: { kind: "case", id: "kubernetes-exit" } },
] as const;

export interface CaseStudy {
  slug: string;
  title: string;
  /** One-sentence hook, written as the outcome. */
  summary: string;
  context: string;
  problem: string;
  approach: string[];
  results: { value: string; label: string }[];
  stack: string[];
}

/** Confidential AI travel platform — anonymized. */
export const caseStudies: CaseStudy[] = [
  {
    slug: "ai-assistant-booking",
    title: "Travel search and booking inside AI assistants",
    summary: "Took a founder's short brief to a live MCP connector for Claude and ChatGPT in 13 days.",
    context: "AI travel platform · confidential",
    problem:
      "The founder wanted customers to plan trips from the AI assistants they already use. The brief set the goal but not the rules: what an assistant may see, when it may hold a booking, or how payment should work.",
    approach: [
      "Settled the rules first: OAuth sign-in, and nothing is held without a yes to the exact total. Claude can hold some bookings and return a Stripe payment link. ChatGPT searches and prices, then hands over to the website.",
      "Directed coding agents through the build, with separate agents reviewing their work. I made the product and risk decisions and gave the go for production.",
      "Ran 58 live checks through a real Claude client: 46 passed, 6 were blocked, and the 6 that failed were fixed and released the same day. Then worked through the founder's own retests.",
    ],
    results: [
      { value: "13 days", label: "from written brief to a live connector" },
      { value: "9", label: "kinds of travel searchable from a chat" },
      { value: "46 of 58", label: "live checks passed first time, and the 6 failures fixed that day" },
    ],
    stack: ["MCP", "Python", "FastAPI", "OAuth", "Stripe"],
  },
  {
    slug: "kubernetes-exit",
    title: "Cutting the AWS bill, then leaving Kubernetes",
    summary: "Cut AWS spend by about 40% by right-sizing. Two months later, moved the live platform off Kubernetes with zero errors.",
    context: "AI travel platform · confidential",
    problem:
      "The startup's AWS bill ran about $500 a month while the Kubernetes nodes sat at 3–5% CPU. Suppliers only accepted traffic from one approved address, so a migration that changed it would break bookings.",
    approach: [
      "Right-sized the servers, moved Postgres to a cheaper ARM instance and deleted a forgotten database, all in Terraform. That took the bill from about $500 to $298 a month.",
      "Caught that seven 'idle' addresses were really in use by the load balancer and network. Releasing them would have taken the site down.",
      "Then moved production to two ARM servers, carried the approved address across, and watched it for an hour before retiring the cluster.",
    ],
    results: [
      { value: "0", label: "5xx or Sentry errors through the cutover" },
      { value: "$500 → $298", label: "monthly AWS run-rate, before the move" },
      { value: "1 hour", label: "watched live before the old cluster was retired" },
    ],
    stack: ["Terraform", "AWS EC2 / RDS", "Docker Compose", "Cloudflare", "Postgres"],
  },
  {
    slug: "refund-guarantee",
    title: "Refunds when a booking fails after payment",
    summary: "Built automatic refunds across 6 booking types for when payment succeeds and the booking doesn't.",
    context: "AI travel platform · confidential",
    problem:
      "A customer paid for a flight, then the airline supplier rejected the booking. The money was taken, there was no ticket and nothing refunded it. The bug was invisible on the test environment.",
    approach: [
      "Refund straight away when the supplier gives a definite no, and sweep every 10 minutes for payments that got stuck.",
      "Check with the supplier before refunding. If it can't confirm that nothing was booked, alert a person instead of guessing.",
      "Along the way, found train and eSIM payments that weren't linked to their bookings, and a repeated payment message that could flip a refund back to paid.",
    ],
    results: [
      { value: "6", label: "booking types covered" },
      { value: "10 min", label: "sweep interval for stuck payments" },
      { value: "2", label: "silent money bugs found and fixed" },
    ],
    stack: ["Python", "FastAPI", "Stripe", "Postgres", "SQLAlchemy"],
  },
  {
    slug: "signup-forensics",
    title: "Why sign-ups were failing",
    summary: "Turned a vague 'users get stuck' report into per-platform root causes, then shipped the production fix.",
    context: "AI travel platform · confidential",
    problem:
      "The founder reported users stuck on white pages and redirect loops when signing up with Google or Apple. Nobody knew how many, or on which platform.",
    approach: [
      "Pulled the telemetry first. Over three days 98% of sign-ups were mobile, and Android users never got in 36% of the time against 18% on iOS. One looped 43 times.",
      "Ruled out the deep-link SDK everyone suspected, and reproduced the real web cause: a hidden captcha that never settled inside the OAuth callback.",
      "Shipped a watchdog and failure screen on the callback, onboarding retries, and an in-app-browser escape hatch.",
    ],
    results: [
      { value: "98%", label: "of sign-ups on mobile, in a three-day sample" },
      { value: "36% vs 18%", label: "Android vs iOS failure rate isolated" },
      { value: "43", label: "redirect loops for the worst-hit user" },
    ],
    stack: ["React", "Clerk OAuth", "PostHog", "Sentry", "Expo"],
  },
  {
    slug: "performance",
    title: "Making the slow parts fast",
    summary: "Cut an uncached city search from about 11 seconds to 4.5, flight filters from 300 ms to 20 ms, and autocomplete from 8 queries a keystroke to 1.",
    context: "AI travel platform · confidential",
    problem:
      "An uncached hotel search in the busiest city took about 11 seconds. Flight filters froze the page for a third of a second per click, and every autocomplete keystroke fired eight database queries.",
    approach: [
      "Timed each step of a live search: most of it was waiting on a slow supplier, then a cold database lookup. Shortened the wait, fixed the lookup and pre-loaded the busiest cities. 93 of 100 hotels still came back priced.",
      "Profiled flight filter and sort clicks and removed the long tasks behind them.",
      "Rewrote destination lookup to one indexed query, checked against all 326 existing cases. Lazy-loaded the hotel map, which cut that page from 250 to 204 KB.",
    ],
    results: [
      { value: "~11 → 4.5 s", label: "uncached search, busiest city, live site" },
      { value: "~300 → ~20 ms", label: "flight filter click" },
      { value: "8 → 1", label: "queries per keystroke" },
    ],
    stack: ["React 19", "Vite", "Postgres indexes", "Chrome DevTools"],
  },
  {
    slug: "memory-dom",
    title: "Out of memory, on the phone and the server",
    summary: "Cut the memory the Android app and the bookings API need for accounts with a lot of bookings, by rendering and returning only what's needed.",
    context: "AI travel platform · confidential",
    problem:
      "A test account with hundreds of bookings could run the Android app out of memory on the Bookings tab, and a similar account pushed the API server to 625 MB. One response weighed about 443 MB because a profile photo was copied into every booking.",
    approach: [
      "Switched the bookings list to a windowed FlatList so only rows near the screen exist as native views.",
      "Bounded the bookings endpoint with server-side buckets and limits, and stopped embedding inline images in booking payloads.",
      "Cut what the UI mounts elsewhere too: the hotel page renders five room types with Show more, and the photo carousel animates at most two slides.",
    ],
    results: [
      { value: "6,390 → 2,095", label: "native views on the Bookings tab" },
      { value: "121 → 68 MB", label: "peak Java heap, no longer climbing" },
      { value: "54 → 35 MB", label: "peak memory serving a 1,365-booking test account" },
    ],
    stack: ["React Native", "FlatList", "FastAPI", "Python tracemalloc", "React"],
  },
  {
    slug: "data-security",
    title: "Customer data, locked at the database",
    summary: "Enforced Postgres row-level security on 20 customer tables, so one missed filter in the code can't expose someone else's data.",
    context: "AI travel platform · confidential",
    problem:
      "Keeping one customer's records apart from another's shouldn't depend on every query in the application getting it right.",
    approach: [
      "Wrote 28 forced RLS policies with session-scoped user context and shipped them to production.",
      "Replaced 11 ad-hoc rate limiters with one tiered limiter and capped request bodies.",
    ],
    results: [
      { value: "20", label: "tables under forced RLS" },
      { value: "28", label: "policies in production" },
      { value: "11 → 1", label: "rate limiters consolidated" },
    ],
    stack: ["Postgres RLS", "FastAPI", "Redis"],
  },
  {
    slug: "ci-rescue",
    title: "Un-breaking CI for the whole team",
    summary: "Took a test gate that had failed 158 runs in a row back to green, and stopped CI burning 1,340 minutes a day.",
    context: "AI travel platform · confidential",
    problem:
      "The backend unit gate had failed on every run that month, so nobody trusted it, and the org kept running out of GitHub Actions minutes.",
    approach: [
      "Audited 8,689 Actions minutes and found dev-branch re-runs alone used 23% of the org's budget.",
      "Fixed 111 of 113 stale tests grouped by root cause, and quarantined the 2 that pointed to a real bug for its owner.",
      "Cached dependencies and cut redundant runs.",
    ],
    results: [
      { value: "15,326", label: "tests passing" },
      { value: "12.3 → 7.0 min", label: "backend test job" },
      { value: "~1,340 min", label: "Actions minutes saved per day" },
    ],
    stack: ["GitHub Actions", "pytest", "Vitest"],
  },
];

/**
 * Case studies from public employers. `context` names the employer, unlike
 * the confidential set above.
 */
export const roleCaseStudies: CaseStudy[] = [
  {
    slug: "trestle-agents",
    title: "From ticket to pull request, with agents",
    summary: "Built and ran an agent pipeline that took Jira tickets to pull requests, with my approval before every merge.",
    context: "Trestle · Agent pipeline",
    problem:
      "Every ticket meant setting up a branch, prompting an agent, waiting, testing and writing up the change by hand. Pull requests arrived with no proof that the change worked.",
    approach: [
      "A scheduled script read Jira and started one manager agent per ticket. The script made no model calls, so looking for work cost nothing.",
      "Each manager ran planner, builder, reviewer and QA agents in separate worktrees. Every pull request had to carry screenshots, a recording and a diagram of what changed.",
      "The first version reviewed and tested everything automatically, which used too many tokens. I put second reviews and QA runs behind my yes, and capped the work at five tickets in flight.",
    ],
    results: [
      { value: "27", label: "tickets picked up in under four weeks" },
      { value: "Every merge", label: "needed my approval" },
    ],
    stack: ["Claude Code", "T3 Code", "Hermes", "MCP", "Python"],
  },
  {
    slug: "trestle-memory",
    title: "Making a heavy admin portal light",
    summary: "Led a 13-month memory effort on the developer portal: DOM nodes at page load down 46–56% on every audited page, and one leak cut by 97%.",
    context: "Trestle · Developer portal",
    problem:
      "The portal's admin pages got heavier the longer people used them. Paging through users left closed drawers alive in memory, and the usage table mounted all 450 rows at once.",
    approach: [
      "Built a heap-snapshot harness and traced the retained memory to closed MUI drawers that stayed mounted; drawers now unmount after their exit transition.",
      "Windowed the usage table in about 60 lines instead of adding a library, so only the rows on screen exist.",
      "Added timer-cleanup hooks, Chart.js teardown and memoized rows, then a bundle-size check in CI. Measured in the lab, with garbage collection forced before each snapshot.",
    ],
    results: [
      { value: "+13.3 → +0.4 MB", label: "memory kept per cycle on the admin Users page" },
      { value: "13,200 → 1,220", label: "DOM nodes there after six cycles of use" },
      { value: "450 → 19", label: "table rows mounted at once" },
    ],
    stack: ["React", "MUI", "Redux", "Chart.js", "Chrome DevTools", "Jenkins"],
  },
  {
    slug: "zania-soc2",
    title: "Compliance features that closed a deal",
    summary: "Built SOC 2 Type II features inside an AI compliance agent that helped close a new enterprise client.",
    context: "Zania · AI compliance platform",
    problem:
      "Enterprise buyers of an AI compliance agent expect SOC 2 Type II workflows built into the product, not bolted on.",
    approach: [
      "Implemented the SOC 2 Type II features in the agent's React front end.",
      "Worked across time zones with the US product and backend teams.",
      "Built the third-party risk assessment portal and single sign-on alongside them.",
    ],
    results: [
      { value: "SOC 2 Type II", label: "features shipped in the AI agent" },
      { value: "1", label: "new enterprise client closed" },
    ],
    stack: ["React", "TypeScript", "AI agents"],
  },
  {
    slug: "factwise-bom",
    title: "A Bill of Materials that scales",
    summary: "Owned the BOM module end to end, took it from 15 items to 600, and helped win a $100K ARR client.",
    context: "FactWise · Procurement SaaS",
    problem:
      "The Bill of Materials view slowed down as trees grew past a hundred nested items — exactly the scale an enterprise prospect worked at.",
    approach: [
      "Designed recursive BOM structures for deeply nested items.",
      "Gave every node its own Redux selector so editing one item re-renders only that item, not the tree.",
      "Mentored two to three engineers on the architecture so they could ship modules on their own.",
    ],
    results: [
      { value: "$100K", label: "ARR enterprise client it helped win" },
      { value: "600", label: "items in one tree, up from 15" },
      { value: "1 node", label: "re-renders per edit" },
    ],
    stack: ["React", "Redux", "TypeScript"],
  },
  {
    slug: "wowrooms-search",
    title: "Hotel search that held at peak",
    summary: "Built the hotel search API in Go and kept it up through festival-season traffic spikes.",
    context: "Wow Rooms (Hourly Rooms) · Hotel booking",
    problem:
      "Festival peak hours brought traffic spikes to hotel search, the core of the booking platform.",
    approach: [
      "Built the search API in Go as the platform's core search layer.",
      "Led the vendor app's front end and built Node.js and Prisma services behind it.",
      "Shipped an internal booking system end to end on AWS with Docker.",
    ],
    results: [
      { value: "Go", label: "search API, core of the platform" },
      { value: "Peak", label: "festival traffic held without degradation" },
    ],
    stack: ["Go", "Node.js", "Next.js", "Prisma", "AWS"],
  },
];

/**
 * How the way I build has changed, each stage anchored to a sourced example.
 */
export const workflow = {
  title: "I keep rebuilding how I build",
  intro:
    "The tools change every few months. I change with them, because the goal isn't the editor — it's how much good work reaches production.",
  stages: [
    {
      era: "Then",
      setup: "VS Code, scripts, AI autocomplete",
      body: "I typed the code. A module like the FactWise Bill of Materials took weeks of focused work.",
      example: "BOM module · weeks",
    },
    {
      era: "Next",
      setup: "Claude Code agents in tmux",
      body: "Several Claude Code sessions in tmux panes and windows, each on its own thread of work, while I review and steer.",
      example: "Parallel work threads",
    },
    {
      era: "Now",
      setup: "T3 Code orchestration",
      body: "Agents build in isolated worktrees and review each other's work. I set the brief, make the risk calls and decide what goes to production.",
      example: "Promo codes on 7 checkout flows · built in 2 days",
    },
  ],
} as const;

/**
 * Standout "AI Wrapped" (standout.work), scored 2026-10-30 from Claude Code /
 * Codex history. Source: the card image in public/standout-wrapped.png.
 * Retail token cost is intentionally omitted.
 */
export const standout = {
  score: "97",
  outOf: "100",
  rank: "Top 3% of 5,456 developers",
  tier: "Unicorn",
  style: "AI-Native Engineer",
  bars: [
    { label: "Intensity", value: 92 },
    { label: "Consistency", value: 96 },
  ],
  stats: [
    { value: "2.6", label: "parallel agents on average" },
    { value: "4,364", label: "agent sessions" },
    { value: "11B", label: "tokens in the last 30 days" },
    { value: "02:00", label: "peak hour in India — mid-afternoon in the US" },
  ],
  card: "/standout-wrapped.png",
  /** 386×480 thumbnail for the 180px slot; `card` is the full-size original. */
  thumb: "/standout-wrapped-thumb.jpg",
  href: "https://standout.work",
  command: "npx standout",
} as const;

export interface Role {
  company: string;
  title: string;
  period: string;
  location: string;
  metric: string;
  summary: string;
  /** Fuller account for the experience section. */
  highlights: string[];
  stack: string[];
}

/** Public employment history. */
export const roles: Role[] = [
  {
    company: "Trestle",
    title: "Software Engineer, Frontend",
    period: "2025 — now",
    location: "Remote · US",
    metric: "New product, first version to live",
    summary:
      "Main front-end author of the Decision Console, from first version to production. Built an agent pipeline for Jira tickets, and led a 13-month memory effort on the developer portal.",
    highlights: [
      "Main front-end author of the Decision Console, a customer-facing product, from its first version to production.",
      "Built and ran an agent pipeline that took Jira tickets to pull requests, with my approval before every merge. It picked up 27 tickets in under four weeks.",
      "Redesigned the developer portal homepage around how developers evaluate the API, and rebuilt the wallet UI with clearer transaction flows and balance states.",
      "Led a 13-month, ~90-ticket memory effort on the portal. In lab tests, DOM nodes at page load fell 46–56% on every audited page, an admin-page leak shrank 97% (+13.3 → +0.4 MB per cycle), and a windowed usage table went from 450 to 19 mounted rows.",
      "Built HTTP-only cookie sign-in across the front end and two Java backends.",
    ],
    stack: ["Next.js", "React", "TypeScript", "MUI", "Java"],
  },
  {
    company: "Zania",
    title: "Software Engineer",
    period: "2024 — 2025",
    location: "Remote · San Francisco",
    metric: "Enterprise client closed",
    summary: "Built SOC 2 Type II features inside an AI compliance agent that helped close a new enterprise customer.",
    highlights: [
      "Implemented SOC 2 Type II compliance features inside an AI compliance agent, contributing directly to closing a new enterprise client.",
      "Built the third-party risk assessment portal and single sign-on for client accounts.",
      "Worked across time zones with the US product and backend teams.",
    ],
    stack: ["React", "TypeScript", "AI agents"],
  },
  {
    company: "FactWise",
    title: "Frontend Engineer",
    period: "2023 — 2024",
    location: "Mumbai · On-site",
    metric: "$100K ARR client won",
    summary:
      "Owned the Bill of Materials module: recursive trees of hundreds of items, with per-node Redux selectors so one edit never re-renders the tree. Mentored junior engineers.",
    highlights: [
      "Owned the Bill of Materials module end to end, helping secure a $100K ARR enterprise client.",
      "Took the BOM view from 15 items to 600 with recursive trees and per-node Redux selectors, so one edit never re-renders the tree.",
      "Built data-heavy dashboards for real-time bid analysis, pricing trends and purchase decisions inside a large legacy codebase.",
      "Mentored two to three junior engineers on architecture and code review until they shipped modules on their own.",
    ],
    stack: ["React", "Redux", "TypeScript"],
  },
  {
    company: "Wow Rooms (Hourly Rooms)",
    title: "Software Development Engineer",
    period: "2022 — 2023",
    location: "Mumbai",
    metric: "Held festival peak traffic",
    summary: "Built the hotel search API in Go and the vendor booking app; shipped an internal booking system end to end on AWS.",
    highlights: [
      "Built a high-performance hotel search API in Go — the platform's core search layer — that held festival peak traffic without degradation.",
      "Led the front end of the vendor mobile app (bookings, inventory, real-time availability) and built its Node.js / Express services on Prisma.",
      "Built an internal booking management app end to end in Next.js, Express and Prisma, deployed on AWS with Docker.",
      "Designed the booking workflow between hotel vendors and the operations team.",
    ],
    stack: ["Go", "Node.js", "Next.js", "Prisma"],
  },
];

export interface OpenWork {
  name: string;
  kind: string;
  summary: string;
  detail: string;
  href: string;
}

export const openWork: OpenWork[] = [
  {
    name: "termbridge",
    kind: "Open source · MCP",
    summary: "A terminal an AI agent and a human can drive at the same time.",
    detail:
      "MCP server over tmux with write-lock arbitration: grab the keyboard and the agent pauses, let go and it resumes. Eight-package Bun monorepo, 600+ tests, published on npm under @termbridge.",
    href: "https://github.com/shivang2000/termbridge",
  },
  {
    name: "Alertforge",
    kind: "Open source · AI devtool",
    summary: "Sentry alert in, reviewed draft PR out.",
    detail:
      "Self-hosted pipeline: alert → Claude triage → Claude Code fix in an isolated worktree → draft PR with a second-pass review. Never auto-merges.",
    href: "https://github.com/shivang2000/sentry-fixer-bot",
  },
  {
    name: "n8n-nodes-trestle",
    kind: "Public integration · contributor",
    summary: "Trestle's phone and contact checks as an n8n node.",
    detail:
      "One of seven contributors. Moved it to n8n's authenticated request helper, fixed how results link back to their input items, and kept its dependencies patched.",
    href: "https://github.com/TrestleIQ/n8n-nodes-trestle",
  },
  {
    name: "Archestra",
    kind: "Merged contribution",
    summary: "Copy buttons for code blocks in an MCP gateway's chat artifacts.",
    detail:
      "PR #3868: reused the codebase's existing CodeBlock pair through a ReactMarkdown pre override, with tests for single, inline and multiple blocks. +102 / −1.",
    href: "https://github.com/archestra-ai/archestra/pull/3868",
  },
];

/** Grouped by how often used, not by category. */
export const stack = [
  { label: "Every day", items: ["TypeScript", "React 19", "Next.js", "React Native / Expo", "Tailwind", "Python", "FastAPI", "Postgres"] },
  { label: "Production", items: ["Stripe", "Redis", "Terraform", "AWS", "Cloudflare", "Docker", "GitHub Actions"] },
  { label: "Observability", items: ["Sentry", "PostHog", "k6 load tests"] },
  { label: "AI", items: ["Claude Code", "MCP servers", "T3 Code", "Multi-model review"] },
] as const;

export const howIWork = [
  {
    title: "Own it to production",
    body: "I don't hand off at the PR. I release, watch the dashboards, and fix what breaks.",
  },
  {
    title: "Data before opinions",
    body: "Telemetry first, then the hypothesis. Most 'obvious' causes I've chased turned out to be red herrings.",
  },
  {
    title: "AI-native, human-accountable",
    body: "Coding agents build and review in parallel. The brief, the risk calls and the decision to ship are mine.",
  },
] as const;
