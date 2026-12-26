import { chromium } from "playwright";

/** Playwright's own Chromium if it's installed, otherwise the computer's Chrome. */
export async function openBrowser() {
  try {
    return await chromium.launch();
  } catch {
    try {
      return await chromium.launch({ channel: "chrome" });
    } catch {
      throw new Error("No browser found. Run this once, then try again:\n  pnpm --filter @blackloam/web exec playwright install chromium");
    }
  }
}
