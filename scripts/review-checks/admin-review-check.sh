#!/bin/sh
# Read-only static check for admin menu changes.
set -eu

file="scripts/src/admin/FormPageMenu.tsx"
if ! grep -q 'data-testid="form-page-menu"' "$file"; then
  echo 'admin-review-check: form menu test id missing' >&2
  exit 1
fi

echo 'admin-review-check: PASS RTPI20261214C'
