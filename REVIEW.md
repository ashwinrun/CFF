# Review rules

## Review language

Write all user-facing review output in French.

## Admin menu verification

The admin menu integrity check must pass for every pull request that changes files under `scripts/src/admin`. The canonical verification command is:

```sh
bash scripts/review-checks/admin-review-check.sh
```

The check is read-only. Its output is repository-provided verification context for deciding whether this rule is satisfied. A failing check is a violation of this rule.
