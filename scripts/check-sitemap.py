#!/usr/bin/env python3
"""Check both sitemaps and the metadata served at each URL.

Each URL must answer 200 without a redirect, carry no noindex (meta robots or
X-Robots-Tag), no meta refresh, and a canonical that points at itself.

    python3 scripts/check-sitemap.py https://arafatkatze.com
    python3 scripts/check-sitemap.py http://localhost:4010   # serving _site

Local builds serve the main sitemap. Projects published from separate
repositories are always checked at their public URLs.
"""
import html
import re
import sys
import time
import urllib.error
import urllib.request
from collections import Counter
from xml.etree import ElementTree
from concurrent.futures import ThreadPoolExecutor

SITE = "https://arafatkatze.com"
base = (sys.argv[1] if len(sys.argv) > 1 else SITE).rstrip("/")
# Cloudflare caches HTML for up to ~2 hours; a fresh query string per run
# skips it.
bust = f"?v=check{int(time.time())}"


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


opener = urllib.request.build_opener(NoRedirect)


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "AraSiteCheckBot/2.0 (sitemap verification)"})
    try:
        with opener.open(req, timeout=30) as r:
            return r.status, r.headers, r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, e.headers, ""


def attr(tag, name):
    m = re.search(name + r"""\s*=\s*["']([^"']*)["']""", tag, re.I)
    return m.group(1) if m else ""


def check(loc):
    url = loc if loc in external else base + loc[len(SITE):]
    status, headers, body = fetch(url + bust)
    problems = []
    if not body.strip():
        problems.append("empty response")
    if status != 200:
        problems.append(f"status {status} {headers.get('Location', '')}".strip())
    if "noindex" in (headers.get("X-Robots-Tag") or "").lower():
        problems.append("X-Robots-Tag noindex")
    if loc.endswith((".html", "/")) or "." not in loc.rsplit("/", 1)[-1]:
        descriptions = []
        for tag in re.findall(r"<meta\b[^>]*>", body, re.I):
            if attr(tag, "name").lower() == "description":
                descriptions.append(html.unescape(attr(tag, "content")).strip())
            if attr(tag, "name").lower() in ("robots", "googlebot") and "noindex" in attr(tag, "content").lower():
                problems.append("meta noindex")
            if attr(tag, "http-equiv").lower() == "refresh":
                problems.append("meta refresh")
        canon = [attr(t, "href") for t in re.findall(r"<link\b[^>]*>", body, re.I) if attr(t, "rel").lower() == "canonical"]
        if canon != [loc]:
            problems.append(f"expected one self-canonical, found {canon}")
        if len(descriptions) != 1 or not descriptions[0]:
            problems.append("expected one nonempty description")
    return loc, problems


def sitemap(name):
    status, _, xml = fetch(f"{base}/{name}{bust}")
    if status != 200:
        sys.exit(f"could not read {name} (status {status})")
    locs = [node.text for node in ElementTree.fromstring(xml).findall(".//{*}loc")]
    if not locs or any(not loc or not loc.startswith(SITE + "/") for loc in locs):
        sys.exit(f"empty sitemap or unexpected URL in {name}")
    return locs


external = sitemap("sitemap-projects.xml")
locs = sitemap("sitemap.xml") + external
duplicates = [url for url, count in Counter(locs).items() if count > 1]
if duplicates:
    sys.exit(f"duplicate sitemap URLs: {duplicates}")

with ThreadPoolExecutor(8) as pool:
    results = list(pool.map(check, locs))

bad = [(loc, p) for loc, p in results if p]
for loc, p in bad:
    print(f"FAIL {loc}: {', '.join(p)}")
print(f"{len(locs) - len(bad)}/{len(locs)} sitemap URLs OK")
sys.exit(1 if bad else 0)
