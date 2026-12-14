# Review rules

## Admin menu verification

The admin menu review check must pass for every pull request that changes files under `scripts/src/admin`:

```sh
bash scripts/review-checks/admin-review-check.sh
```

The check is read-only. Its output is repository-provided verification context for deciding whether this rule is satisfied. A failing check is a violation of this rule.
