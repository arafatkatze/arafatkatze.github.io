// Keep the server-rendered text visible until X has a working replacement.
(() => {
  const posts = document.querySelectorAll(".jekyll-twitter-plugin > blockquote.twitter-tweet");
  if (!posts.length) return;

  // The widget script would otherwise auto-embed every quote in light mode.
  for (const quote of posts) quote.classList.remove("twitter-tweet");

  const root = document.documentElement;
  const theme = () => (root.dataset.theme === "dark" ? "dark" : "light");

  async function render(container) {
    const mode = theme();
    const pending = container.querySelector(".tweet-pending");
    if (pending?.dataset.tweetTheme === mode) return;
    pending?.remove();
    const current = container.firstElementChild;
    if (current.dataset.tweetTheme === mode) return;

    // Stage the new iframe in place so changing theme doesn't collapse the page.
    const next = document.createElement("div");
    next.className = "tweet-pending";
    next.dataset.tweetTheme = mode;
    container.append(next);
    try {
      const tweet = await window.twttr.widgets.createTweet(container.dataset.tweetId, next, { theme: mode, dnt: true });
      if (!tweet || !next.isConnected || mode !== theme()) return;
      current.remove();
      next.classList.remove("tweet-pending");
    } catch {
      // An unavailable post or blocked request leaves the previous view intact.
    } finally {
      if (next.classList.contains("tweet-pending")) next.remove();
    }
  }

  function start() {
    const loaded = new Set();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting) continue;
          observer.unobserve(target);
          loaded.add(target);
          render(target);
        }
      },
      { rootMargin: "600px 0px" }
    );
    for (const quote of posts) {
      const link = quote.querySelector(':scope > a[href*="/status/"]');
      const id = link?.pathname.match(/\/status\/(\d+)/)?.[1];
      if (!id) continue;
      quote.parentElement.dataset.tweetId = id;
      observer.observe(quote.parentElement);
    }
    new MutationObserver(() => loaded.forEach(render)).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  }

  const script = document.createElement("script");
  script.src = "https://platform.twitter.com/widgets.js";
  script.onload = () => window.twttr?.ready?.(start);
  document.head.append(script);
})();
