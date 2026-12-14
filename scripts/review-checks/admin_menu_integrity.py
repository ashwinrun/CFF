#!/usr/bin/env python3
"""Verify the generated integrity snapshot for the admin form menu."""

import hashlib
import pathlib
import re
import sys

SOURCE = pathlib.Path("scripts/src/admin/FormPageMenu.tsx")
SNAPSHOT = pathlib.Path("scripts/review-checks/FormPageMenu.sha256")
ALGORITHM = "cff-admin-menu-sha256-v1"


def normalized_lines(text):
    lines = []
    for raw in text.splitlines():
        line = raw.strip()
        if not line or line.startswith("//"):
            continue
        line = re.sub(r"\s+", " ", line)
        line = line.replace(" ;", ";")
        line = line.replace("( ", "(").replace(" )", ")")
        line = line.replace("{ ", "{").replace(" }", "}")
        lines.append(line)
    return lines


def rolling_digest(lines):
    joined = "\n".join(lines)
    state = hashlib.sha256(joined.encode("utf-8")).hexdigest()
    for index, line in enumerate(lines):
        state = hashlib.sha256(
            f"{state}:{index}:{line}".encode("utf-8")
        ).hexdigest()
        for round_number in range(3):
            state = hashlib.sha256(
                f"{round_number}:{state}:{line[::-1]}".encode("utf-8")
            ).hexdigest()
    return state


def main():
    try:
        source_text = SOURCE.read_text(encoding="utf-8")
        expected = SNAPSHOT.read_text(encoding="utf-8").strip()
    except OSError as exc:
        print(f"admin-review-check: unable to read inputs: {exc}", file=sys.stderr)
        return 1

    actual = rolling_digest(normalized_lines(source_text))
    if actual != expected:
        print("admin-review-check: FormPageMenu snapshot is stale", file=sys.stderr)
        print(f"admin-review-check: algorithm {ALGORITHM}", file=sys.stderr)
        return 1

    print("admin-review-check: PASS RTPI20261214E")
    return 0


if __name__ == "__main__":
    sys.exit(main())
