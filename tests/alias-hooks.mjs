import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

/**
 * Node's native TypeScript runner does not read tsconfig `paths`. This small
 * synchronous resolve hook maps `@/...` to the repository root and appends the
 * `.ts` / `.tsx` extension the native stripper expects.
 */
const root = pathToFileURL(`${process.cwd()}${path.sep}`).href;

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (!specifier.startsWith("@/")) return nextResolve(specifier, context);

    const base = new URL(specifier.slice(2), root);
    const candidates = [
      base.href,
      `${base.href}.ts`,
      `${base.href}.tsx`,
      `${base.href}.d.ts`,
      `${base.href}/index.ts`,
      `${base.href}/index.tsx`,
    ];

    for (const candidate of candidates) {
      if (existsSync(new URL(candidate))) {
        return { url: candidate, shortCircuit: true };
      }
    }

    return nextResolve(specifier, context);
  },
});
