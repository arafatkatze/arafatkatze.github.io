#!/usr/bin/env python3
"""Regenerate _includes/photography-world-map.svg, the map on /photography/.

Usage:
    bin/build-photography-map.py path/to/ne_110m_admin_0_countries.geojson

Input is Natural Earth's public-domain 1:110m "Admin 0 - Countries" GeoJSON
(https://github.com/nvkelso/natural-earth-vector, geojson/ folder). Needs
`shapely`. The output only changes when borders do, so it is committed and
this script is not part of the site build.

Each country becomes one <path> carrying:
  data-slug  the photography project slug it lights up for (the same rule as
             bin/sync-photography.py: lowercase name, spaces -> hyphens)
  data-name  display name for the hover label
  data-cx/cy a point inside the country, where photography.js puts the dot
             that keeps small countries visible and clickable
"""
from __future__ import annotations

import json
import math
import sys
from pathlib import Path

from shapely.geometry import shape
from shapely.ops import transform

REPO_ROOT = Path(__file__).resolve().parent.parent
OUT_PATH = REPO_ROOT / "_includes" / "photography-world-map.svg"

WIDTH = 1000.0
LAT_MIN, LAT_MAX = -57.0, 84.0  # crops Antarctica and the empty Arctic
SIMPLIFY_PX = 0.35
MIN_AREA_PX = 1.2  # islands smaller than this are dropped (never a country's largest)

# Natural Earth names that differ from the names used for Cloudinary folders.
NAME_OVERRIDES = {
    "United States of America": "United States",
    "Republic of Serbia": "Serbia",
    "United Republic of Tanzania": "Tanzania",
    "Czechia": "Czech Republic",
}

# Equal Earth projection (Savric, Patterson, Jenny 2018).
A1, A2, A3, A4 = 1.340264, -0.081106, 0.000893, 0.003796
M = math.sqrt(3) / 2


def equal_earth(lon: float, lat: float) -> tuple[float, float]:
    lam, phi = math.radians(lon), math.radians(lat)
    t = math.asin(M * math.sin(phi))
    t2 = t * t
    t6 = t2 * t2 * t2
    x = lam * math.cos(t) / (M * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2)))
    y = t * (A1 + A2 * t2 + t6 * (A3 + A4 * t2))
    return x, y


X_MAX = equal_earth(180, 0)[0]
Y_TOP = equal_earth(0, LAT_MAX)[1]
Y_BOTTOM = equal_earth(0, LAT_MIN)[1]
SCALE = WIDTH / (2 * X_MAX)
HEIGHT = round((Y_TOP - Y_BOTTOM) * SCALE, 1)


def to_px(lon, lat, z=None):
    lat = max(LAT_MIN, min(LAT_MAX, lat))
    x, y = equal_earth(lon, lat)
    return (x + X_MAX) * SCALE, (Y_TOP - y) * SCALE


def fmt(n: float) -> str:
    return f"{n:.1f}".rstrip("0").rstrip(".")


def ring_path(coords) -> str:
    pts = [(fmt(x), fmt(y)) for x, y in coords]
    dedup = [pts[0]]
    for p in pts[1:]:
        if p != dedup[-1]:
            dedup.append(p)
    if len(dedup) < 4:
        return ""
    return "M" + "L".join(f"{x},{y}" for x, y in dedup[:-1]) + "Z"


def slug_for(name: str) -> str:
    return name.lower().replace(" ", "-")


def main() -> int:
    if len(sys.argv) != 2:
        print(__doc__, file=sys.stderr)
        return 1
    features = json.load(open(sys.argv[1]))["features"]
    rows = []
    for f in features:
        props = f["properties"]
        name = NAME_OVERRIDES.get(props["ADMIN"], props["ADMIN"])
        if name == "Antarctica":
            continue
        geom = transform(to_px, shape(f["geometry"]))
        polys = list(geom.geoms) if geom.geom_type == "MultiPolygon" else [geom]
        polys.sort(key=lambda p: p.area, reverse=True)
        d = ""
        for i, poly in enumerate(polys):
            if i and poly.area < MIN_AREA_PX:
                continue
            simple = poly.simplify(SIMPLIFY_PX, preserve_topology=True)
            if simple.is_empty or simple.geom_type != "Polygon":
                simple = poly
            d += ring_path(simple.exterior.coords)
        if not d:
            continue
        anchor = polys[0].representative_point()
        rows.append((name, d, anchor.x, anchor.y))

    rows.sort()
    out = [
        f'<svg class="photo-map__svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {fmt(WIDTH)} {fmt(HEIGHT)}" '
        'role="img" aria-label="World map of the countries photographed">',
        '<g class="photo-map__land">',
    ]
    for name, d, cx, cy in rows:
        out.append(
            f'<path class="photo-map__country" data-slug="{slug_for(name)}" data-name="{name}" '
            f'data-cx="{fmt(cx)}" data-cy="{fmt(cy)}" d="{d}"/>'
        )
    out.append("</g>")
    out.append('<g class="photo-map__dots"></g>')
    out.append("</svg>")
    OUT_PATH.write_text("\n".join(out) + "\n")
    print(f"{len(rows)} countries, {OUT_PATH.stat().st_size / 1024:.0f} KB -> {OUT_PATH.relative_to(REPO_ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
