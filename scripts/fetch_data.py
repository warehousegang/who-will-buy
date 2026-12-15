"""Download the MineThatData email challenge CSV into data/ and check it is the file we expect.

The file has no stated license, so it is never committed: this script fetches it from Kevin
Hillstrom's original link. It checks the header and the row count, then prints the SHA-256 so the
results can record exactly which file they came from.

Usage: python scripts/fetch_data.py data/hillstrom.csv
"""

import hashlib
import sys
import urllib.request
from pathlib import Path

URL = (
    "http://www.minethatdata.com/"
    "Kevin_Hillstrom_MineThatData_E-MailAnalytics_DataMiningChallenge_2008.03.20.csv"
)
HEADER = (
    "recency,history_segment,history,mens,womens,zip_code,newbie,channel,segment,"
    "visit,conversion,spend"
)
ROWS = 64_000


def check(raw: bytes) -> str:
    lines = raw.decode("utf-8").splitlines()
    if not lines or lines[0].strip().replace('"', "") != HEADER:
        raise SystemExit(f"unexpected header: {lines[0][:200] if lines else '(empty file)'}")
    rows = sum(1 for line in lines[1:] if line.strip())
    if rows != ROWS:
        raise SystemExit(f"expected {ROWS} rows, got {rows}")
    return hashlib.sha256(raw).hexdigest()


def main(out: str) -> None:
    with urllib.request.urlopen(URL, timeout=60) as resp:
        raw = resp.read()
    digest = check(raw)
    path = Path(out)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(raw)
    print(f"wrote {path} ({len(raw):,} bytes, {ROWS:,} rows, sha256 {digest})")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "data/hillstrom.csv")
