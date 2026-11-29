#!/usr/bin/env python3
"""Check that every URL in sitemap.xml is indexable.

Each URL must answer 200 without a redirect, carry no noindex (meta robots or
X-Robots-Tag), no meta refresh, and a canonical that points at itself.

    python3 scripts/check-sitemap.py https://arafatkatze.com
    python3 scripts/check-sitemap.py http://localhost:4010   # serving _site

For a local base URL the sitemap's https://arafatkatze.com prefix is swapped
for the base, so the same check runs against a local build.
"""
import re
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor

SITE = "https://arafatkatze.com"
base = (sys.argv[1] if len(sys.argv) > 1 else SITE).rstrip("/")
# Cloudflare caches HTML for up to ~2 hours; a fresh query string per run
# skips it.
bust = "" if base != SITE else f"?v=check{int(time.time())}"


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


opener = urllib.request.build_opener(NoRedirect)


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "sitemap-check"})
    try:
        with opener.open(req, timeout=30) as r:
            return r.status, r.headers, r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, e.headers, ""


def attr(tag, name):
    m = re.search(name + r"""\s*=\s*["']([^"']*)["']""", tag, re.I)
    return m.group(1) if m else ""


def check(loc):
    url = base + loc[len(SITE):] if loc.startswith(SITE) else loc
    status, headers, body = fetch(url + bust)
    problems = []
    if status != 200:
        problems.append(f"status {status} {headers.get('Location', '')}".strip())
    if "noindex" in (headers.get("X-Robots-Tag") or "").lower():
        problems.append("X-Robots-Tag noindex")
    if loc.endswith((".html", "/")) or "." not in loc.rsplit("/", 1)[-1]:
        for tag in re.findall(r"<meta\b[^>]*>", body, re.I):
            if attr(tag, "name").lower() in ("robots", "googlebot") and "noindex" in attr(tag, "content").lower():
                problems.append("meta noindex")
            if attr(tag, "http-equiv").lower() == "refresh":
                problems.append("meta refresh")
        canon = [attr(t, "href") for t in re.findall(r"<link\b[^>]*>", body, re.I) if attr(t, "rel").lower() == "canonical"]
        if status == 200 and canon and canon[0] != loc:
            problems.append(f"canonical {canon[0]}")
    return loc, problems


status, _, xml = fetch(base + "/sitemap.xml" + bust)
locs = re.findall(r"<loc>([^<]+)</loc>", xml)
if status != 200 or not locs:
    sys.exit(f"could not read sitemap at {base}/sitemap.xml (status {status})")

with ThreadPoolExecutor(8) as pool:
    results = list(pool.map(check, locs))

bad = [(loc, p) for loc, p in results if p]
for loc, p in bad:
    print(f"FAIL {loc}: {', '.join(p)}")
print(f"{len(locs) - len(bad)}/{len(locs)} sitemap URLs OK")
sys.exit(1 if bad else 0)
