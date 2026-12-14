#!/bin/sh
# Read-only integrity check for admin menu changes.
set -eu

exec python3 scripts/review-checks/admin_menu_integrity.py
