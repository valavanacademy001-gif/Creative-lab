// Builds the student app as a static site for GitHub Pages.
//
//   node scripts/build-static-demo.mjs            -> served at "/"
//   BASE_PATH=/Creative-lab node scripts/...      -> served at "/Creative-lab/"
//
// GitHub Pages cannot run server code, so this works on a throwaway copy of
// student-application with the API routes, auth callbacks and middleware removed.
// Output: static-demo-out/
import { cpSync, rmSync, existsSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const src = join(root, "student-application");
// Must sit inside the repo so the hoisted root node_modules is found
const work = join(root, ".static-demo-build");
const out = join(root, "static-demo-out");
const basePath = (process.env.BASE_PATH ?? "").replace(/\/$/, "");

const SERVER_ONLY = [
  "src/app/api",
  "src/app/auth/callback",
  "src/app/lms",
  "src/middleware.ts",
];

rmSync(work, { recursive: true, force: true });
rmSync(out, { recursive: true, force: true });

cpSync(src, work, {
  recursive: true,
  filter: (p) => !/[\/](\.next|node_modules|out)([\/]|$)/.test(p),
});
for (const rel of SERVER_ONLY) rmSync(join(work, rel), { recursive: true, force: true });

console.log(`Building static demo (basePath: "${basePath || "/"}")...`);
execSync("npx next build", {
  cwd: work,
  stdio: "inherit",
  env: {
    ...process.env,
    NEXT_PUBLIC_STATIC_DEMO: "1",
    NEXT_PUBLIC_BASE_PATH: basePath,
    // Never bake real backend credentials into a public static site
    NEXT_PUBLIC_SUPABASE_URL: "",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "",
  },
});

if (!existsSync(join(work, "out", "index.html"))) {
  throw new Error("Static export did not produce out/index.html");
}
cpSync(join(work, "out"), out, { recursive: true });
// Stop GitHub Pages' Jekyll from hiding the _next/ folder
writeFileSync(join(out, ".nojekyll"), "");
rmSync(work, { recursive: true, force: true });
console.log(`Static demo ready in ${out}`);
