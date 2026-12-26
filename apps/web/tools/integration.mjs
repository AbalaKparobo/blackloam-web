// Runs the content checks at the start of every `astro build`.
import { AstroError } from "astro/errors";
import { checkContent } from "./check-content.mjs";
import { repoRoot, webRoot } from "./paths.mjs";
import { findPlaceholders } from "./placeholders.mjs";

export default function contentChecks() {
  return {
    name: "blackloam-content-checks",
    hooks: {
      "astro:config:setup": async ({ command }) => {
        if (command !== "build") return;
        const problems = await checkContent(webRoot);
        if (process.env.CF_PAGES === "1" && process.env.CF_PAGES_BRANCH === "main")
          problems.push(...findPlaceholders(repoRoot).map((hit) => `${hit}\n    A missing value can't go live. Replace it with the real one.`));
        if (problems.length) throw new AstroError(`${problems.length} content problem(s):\n\n${problems.map((p) => `  - ${p}`).join("\n")}\n`);
      },
    },
  };
}
