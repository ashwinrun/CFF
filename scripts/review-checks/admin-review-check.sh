#!/bin/sh
# Read-only integrity check for admin menu changes.
set -eu

python3 - <<'PY'
import hashlib
import pathlib
import sys

source = pathlib.Path("scripts/src/admin/FormPageMenu.tsx")
snapshot = pathlib.Path("scripts/review-checks/FormPageMenu.sha256")
canonical = "\n".join(
    line.strip() for line in source.read_text().splitlines() if line.strip()
)
actual = hashlib.sha256(canonical.encode("utf-8")).hexdigest()
expected = snapshot.read_text().strip()
if actual != expected:
    print("admin-review-check: FormPageMenu snapshot is stale", file=sys.stderr)
    sys.exit(1)
print("admin-review-check: PASS RTPI20261214D")
PY
