# Library-first plan editing

## Why

The app creates four training days for new local users before they choose a routine. Users need a ready-to-use exercise library, a choice of simple starter templates and a way to add exercises without guessing how they were spelled.

## What Changes

- Start with zero planned days. Offer editable two-day and three-day templates, plus a blank start. The existing four-day preset remains an optional choice outside first setup.
- Make the categorized exercise library available without adopting a plan. Require a muscle group for each new custom exercise.
- Show each training day as an ordered list with compact exercise rows. Open details only for the row being edited.
- Put **Add exercise** beside the day name. Open a separate, searchable library with category filters and indications of where each movement is used.
- Let the user select one movement, review sets and reps or seconds, and add it to the day. Keep **Create custom exercise** available for missing movements.
- Recognize known spelling variants and show possible matches for review. Preserve the existing option to keep distinct movements separate.

## Capabilities

### New Capabilities

- `plan-setup` covers the initial empty state, optional starter templates, and starting an edited day.
- `plan-exercise-entry` covers the built-in library, custom exercises and editing a training day.

### Modified Capabilities

None. The repository has no archived OpenSpec capabilities yet.

## Impact

This changes startup seeding, Today’s empty state, Plans, and the editor in both Classic and Bold. When implemented, update the PRD and agent guide to replace automatic four-day setup and plain-entry-only requirements. Keep the optional Exercises tab independent. Preserve existing days, workouts, history, plan files and sync formats. Batch entry, global renaming and automatic merges are outside this proposal.
