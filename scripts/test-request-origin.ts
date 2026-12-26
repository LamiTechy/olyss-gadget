import { requestOrigin } from "../src/lib/site";

const cases: [string, Record<string, string>, string][] = [
  ["local", { host: "localhost:3000" }, "http://localhost:3000"],
  [
    "vercel",
    { host: "olyss-gadget.vercel.app", "x-forwarded-proto": "https" },
    "https://olyss-gadget.vercel.app",
  ],
  [
    "custom domain",
    { host: "olyssgadget.com", "x-forwarded-proto": "https, http" },
    "https://olyssgadget.com",
  ],
  ["no host", {}, "http://localhost:3000"],
];

let failed = 0;
for (const [name, headers, expected] of cases) {
  const origin = requestOrigin(new Request("http://x", { headers }));
  const ok = origin === expected;
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${origin}`);
}
process.exit(failed ? 1 : 0);
