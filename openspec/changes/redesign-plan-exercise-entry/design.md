# Design

## Context

Local startup currently installs a four-day rotation. Account startup already leaves days empty. The app stores one workout template per training day and snapshots workouts.

## Goals / Non-Goals

Make the first routine optional and provide the same library on new, restored and signed-in installations. Keep the existing plan file format, archived days and session history. Bulk exercise entry and historical renames are out of scope.

## Decisions

- Seed settings only. Combine saved exercises and the offline catalog at display time. Materialize only selected catalog entries on save. This avoids a migration and duplicate records on every device.
- Use the existing new-day route with a starter query parameter. Keep the two-day Full Body and three-day Push/Pull/Legs examples in local drafts. Keep the optional four-day preset available.
- Use a separate search view for exercise selection. Preserve saved IDs, assignment IDs and timer fields. Reuse compatible catalog aliases. Present ambiguous movements individually and ask for explicit confirmation of distinct custom names.
- Save the selected exercises, changed days, optional replacement rotation and optional workout through one repository transaction. Existing active sessions follow edited day snapshots. Guard against starting two workouts. Preserve the backup and confirmation before replacing an existing rotation.

## Risks / Trade-offs

A change to a plan on another tab can invalidate a draft. Reject stale replacements and updates without discarding the editor state. Unsaved drafts are local to the editing screen. The catalog is searchable on first use even if the optional history tab is hidden.
