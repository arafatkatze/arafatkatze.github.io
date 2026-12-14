// Run after a production Jekyll build with node tests/themed-tweets.spec.mjs.
// Serve the generated page and scripts from disk. No live X or CDN requests.
import { strict as assert } from "node:assert";
import { join } from "node:path";
import { chromium } from "playwright";

const root = process.env.SITE_DIR || "_site";
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const page = await browser.newPage({ colorScheme: "dark" });
  page.setDefaultTimeout(5000);
  const url = "https://site.test/projects/AgenticAi/";
  let block = false;
  await page.route("**/*", (route) => {
    const request = route.request().url();
    if (request === url) return route.fulfill({ path: join(root, "projects/AgenticAi/index.html") });
    const script = request.match(/^https:\/\/site\.test\/assets\/js\/(theme|themed-tweets)\.js\?/);
    if (script) return route.fulfill({ path: join(root, "assets/js", script[1] + ".js") });
    if (block || request !== "https://platform.twitter.com/widgets.js") return route.abort();
    return route.fulfill({
      contentType: "application/javascript",
      body: `window.twttr = {
        ready: fn => fn(),
        widgets: {
          createTweet(id, node, {theme}) {
            const tweet = document.createElement("div");
            tweet.textContent = id;
            tweet.className = "mock-" + theme;
            node.append(tweet);
            if (!window.hold) return Promise.resolve(tweet);
            return new Promise(resolve => window.addEventListener("resume", () => resolve(tweet), {once: true}));
          }
        }
      };`,
    });
  });

  await page.goto(url);
  const first = page.locator("article .jekyll-twitter-plugin").first();
  const rendered = (theme) => first.locator(`:scope > :not(.tweet-pending) > .mock-${theme}`);
  await rendered("dark").waitFor();
  const id = await rendered("dark").textContent();
  assert.match(id, /^\d+$/);
  await page.emulateMedia({ colorScheme: "light" });
  await rendered("light").waitFor();
  await page.emulateMedia({ colorScheme: "dark" });
  await rendered("dark").waitFor();
  await page.locator("#light-toggle").click();
  await rendered("light").waitFor();
  assert.equal(await rendered("light").textContent(), id);
  assert.equal(await first.locator(":scope > *").count(), 1);

  // Hold a dark render in flight while changing back to light.
  await page.evaluate(() => {
    window.hold = true;
  });
  await page.locator("#light-toggle").click();
  await first.locator(".tweet-pending .mock-dark").waitFor({ state: "attached" });
  await page.emulateMedia({ colorScheme: "light" });
  await page.locator("#light-toggle").click();
  await first.locator(".tweet-pending").waitFor({ state: "detached" });
  await page.evaluate(() => window.dispatchEvent(new Event("resume")));
  await rendered("light").waitFor();
  assert.equal(await first.locator(":scope > *").count(), 1);

  block = true;
  await page.reload();
  assert.equal(await page.locator('article blockquote > a[href*="/status/"]').count(), 6);
  assert.equal(await page.locator("article .tweet-pending").count(), 0);
} finally {
  await browser.close();
}
