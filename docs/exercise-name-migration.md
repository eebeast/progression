# One-time exercise name migration

## Scope

The tool operates on the current local database or signed-in account. It never scans other accounts. Rehearse with a backup first. Keep backups outside the repository.

It standardizes matching names and IDs on exercises, plan rows (including archived days), session snapshots and sets. Matching definitions collapse to one active target per compatible group. Other definitions stay archived with their original names and a merge audit. Set IDs, dates, assignment IDs, warm-ups, measurements and prescriptions are preserved. Explicitly distinct, already archived and merged definitions are excluded. Records without a matching definition require separate reconciliation.

## Rehearse offline

From the repository root, run the preview with an exported Progression backup.

```sh
node scripts/migrate-exercises.mjs /path/to/backup.json
```

The default is read-only. For a **local-only** backup you can write a separate file with `--output /path/to/clean.json`. The script rejects an existing output path. It never edits the input. Use Settings for live account changes so the app queues normal versioned updates.

Optional `--mapping /path/to/names.json` overrides individual destinations by exercise ID. Set each intended source to the same spelling to combine it. A null value excludes an ID from suggestions. Review the preview before creating output.

```json
{
  "exercise-id-one": "Barbell Press",
  "exercise-id-two": "Barbell Press",
  "preserve-this-id": null
}
```

## Apply after deployment

1. On the intended app origin and profile, finish any active workout. If signed in, verify the account, allow sync to complete and resolve conflicts first. Avoid concurrent edits on other devices.
2. Open `/settings?migration=exercise-names` and choose **Preview migration**. Review the names, target IDs and counts. The preview groups “Bareballs Press” with “Barbell Press”. It does not assume bench, overhead or incline. Inspect other spellings in **Review all names and other spellings**. Enter matching destinations for unrecognized variants. Check category and equipment for each group.
3. Choose **Download backup**. Verify the file before choosing **Apply migration** and confirming. A stale preview will be rejected. Refresh and review again if the library changed.
4. Preview again and check for remaining changes. Verify exercise histories, a plan, a completed workout and total set counts against the backup. Wait for all account changes to sync and check a second device. Large histories can take several sync operations.
5. Once verified, revert the isolated tool commit and run the verification suite before redeploying. Removing the code does not undo any migrated data.

If verification fails, preserve both exports. A local restore replaces local data. Reimporting an account backup will not undo synced edits. Reconcile that account using the original export and the merge audit before making further changes.
