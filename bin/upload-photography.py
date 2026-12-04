#!/usr/bin/env python3
"""Upload picked photos to Cloudinary, one asset folder per country.

Usage:
    CLOUDINARY_KEY=...  CLOUDINARY_SECRET=...  bin/upload-photography.py PICKS_JSON PREVIEWS_DIR [--dry-run] [--only Country ...]

PICKS_JSON maps a country name to {"picks": [<id>, ...]}; each pick is read
from PREVIEWS_DIR/<id>.jpg. The script refuses any JPEG that still carries GPS
data, so locations never leave the machine.

A country goes into the existing top-level asset folder with the same name
(compared case-insensitively), or a new one named after the country. Uploads
are idempotent: the public id is derived from the photo id and existing assets
are never overwritten. Afterwards run bin/sync-photography.py to regenerate
_data/photography.yml.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import sys
import time
import urllib.error
import urllib.request
import uuid
from base64 import b64encode
from pathlib import Path

CLOUD_NAME = os.environ.get("CLOUDINARY_CLOUD_NAME", "dozxd4znm")
API_BASE = f"https://api.cloudinary.com/v1_1/{CLOUD_NAME}"


def slug_for(name: str) -> str:
    return name.lower().replace(" ", "-")


def has_gps(data: bytes) -> bool:
    """True if a JPEG carries coordinates: an Exif GPS directory (tag 0x8825) or GPS fields in XMP."""
    i = 2
    while i + 4 <= len(data) and data[i] == 0xFF:
        marker, size = data[i + 1], int.from_bytes(data[i + 2 : i + 4], "big")
        if marker == 0xDA:  # start of scan: no more metadata
            break
        if marker == 0xE1 and data[i + 4 : i + 10] == b"Exif\x00\x00":
            tiff = data[i + 10 : i + 2 + size]
            order = "little" if tiff[:2] == b"II" else "big"
            ifd = int.from_bytes(tiff[4:8], order)
            for n in range(int.from_bytes(tiff[ifd : ifd + 2], order)):
                if int.from_bytes(tiff[ifd + 2 + 12 * n : ifd + 4 + 12 * n], order) == 0x8825:
                    return True
        elif marker == 0xE1 and (b"GPSLatitude" in data[i + 4 : i + 2 + size] or b"GPSLongitude" in data[i + 4 : i + 2 + size]):
            return True  # coordinates stored in an XMP packet
        i += 2 + size
    return False


def existing_folders(key: str, secret: str) -> dict[str, str]:
    auth = b64encode(f"{key}:{secret}".encode()).decode()
    req = urllib.request.Request(f"{API_BASE}/folders", headers={"Authorization": f"Basic {auth}"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        return {f["name"].lower(): f["name"] for f in json.load(resp).get("folders", [])}


def upload(key: str, secret: str, path: Path, folder: str, public_id: str) -> str:
    params = {"asset_folder": folder, "overwrite": "false", "public_id": public_id, "timestamp": str(int(time.time()))}
    to_sign = "&".join(f"{k}={params[k]}" for k in sorted(params)) + secret
    fields = dict(params, api_key=key, signature=hashlib.sha1(to_sign.encode()).hexdigest())
    boundary = uuid.uuid4().hex
    body = b""
    for k, v in fields.items():
        body += f'--{boundary}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode()
    body += (
        f'--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="{public_id}.jpg"\r\n'
        "Content-Type: image/jpeg\r\n\r\n"
    ).encode()
    body += path.read_bytes() + f"\r\n--{boundary}--\r\n".encode()
    req = urllib.request.Request(
        f"{API_BASE}/image/upload", data=body, headers={"Content-Type": f"multipart/form-data; boundary={boundary}"}
    )
    for attempt in range(5):  # flaky connections drop large POSTs; the upload is idempotent
        try:
            with urllib.request.urlopen(req, timeout=120) as resp:
                out = json.load(resp)
            return "existing" if out.get("existing") else "uploaded"
        except urllib.error.HTTPError:
            raise
        except (urllib.error.URLError, OSError):
            if attempt == 4:
                raise
            time.sleep(2**attempt)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("picks")
    ap.add_argument("previews")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--only", nargs="*", help="upload only these countries")
    a = ap.parse_args()
    key, secret = os.environ.get("CLOUDINARY_KEY"), os.environ.get("CLOUDINARY_SECRET")
    if not a.dry_run and (not key or not secret):
        print("error: CLOUDINARY_KEY and CLOUDINARY_SECRET must be set in the environment.", file=sys.stderr)
        return 1
    picks = json.load(open(a.picks))
    previews = Path(a.previews)
    folders = {} if a.dry_run else existing_folders(key, secret)
    total = 0
    for country in sorted(picks):
        if a.only and country not in a.only:
            continue
        folder = folders.get(country.lower(), country)
        counts = {"uploaded": 0, "existing": 0}
        for pid in picks[country]["picks"]:
            path = previews / f"{pid}.jpg"
            if has_gps(path.read_bytes()):
                print(f"error: {path.name} still has GPS data; refusing to upload.", file=sys.stderr)
                return 1
            if a.dry_run:
                counts["uploaded"] += 1
                continue
            try:
                counts[upload(key, secret, path, folder, f"{slug_for(country)}-{pid[:16]}")] += 1
            except urllib.error.HTTPError as e:
                print(f"error: {country} {pid[:8]}: HTTP {e.code} {e.read().decode()[:200]}", file=sys.stderr)
                return 1
        total += sum(counts.values())
        print(f"{country} -> {folder!r}: {counts['uploaded']} uploaded, {counts['existing']} already there")
    print(f"\n{total} photos" + (" (dry run, nothing sent)" if a.dry_run else ""))
    return 0


if __name__ == "__main__":
    sys.exit(main())
