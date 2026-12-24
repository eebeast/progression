# One-time exercise name cleanup

## Why

Spelling variants can split a movement across multiple records. Users need to review corrections for every exercise family before consolidating their history.

## What Changes

- Preview verified aliases and allow explicit corrections for other names across the current library.
- Link plans, assignment snapshots and sets to one compatible exercise per reviewed group while retaining each original set.
- Run only on request, back up first, and remove the temporary entry point after production verification.

## Capabilities

### New Capabilities

- `exercise-name-migration` covers reviewing and applying a single account or local library cleanup.

### Modified Capabilities

None.

## Impact

The tool changes saved exercise links and display names only after confirmation. It uses repository transactions and normal sync. It requires no schema migration or direct production database access.
