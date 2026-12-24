# Plans and exercise entry

Variant A was selected in the local preview. See [plan setup](specs/plan-setup/spec.md) and [exercise entry](specs/plan-exercise-entry/spec.md) for the proposed behavior.

## What makes the current flow confusing

- Each exercise expands into a full form. To add one movement to a long plan, the user scrolls past every other movement's controls.
- Typing a name can reuse a saved exercise, create a new one or require a choice. The editor rarely makes the outcome visible before saving.
- The Push preset and catalog both spell “Incline Barbell Press” as “Incline Barebell Press”. The correctly spelled name currently misses that match. Other names, such as “Bench Press” and “Barbell Bench Press”, already have a verified connection.

## First decision

**Add exercise** opens the exercise library. Keep a plain name field for custom creation. This changes the current requirement for plain entry as the only way to add an exercise.

## Suggested walkthrough

1. Start with no planned days. Choose **Preview 3-day plan** and open Push. Each row shows a name and a prescription such as **3 × 8–12**. Tap a row to edit its sets or rep range.
2. Tap **Add exercise**. Search for “incline” or browse Chest. Show saved movements first and distinguish equipment where known.
3. Pick **Incline Barbell Press**, review sets and reps or seconds, then add it to the draft. Show the chosen name and preserve the linked history.
4. If the movement is missing, choose **Create custom exercise** and give it a name and category. A close spelling can prompt a choice. It cannot authorize a merge.

## Proposed scope

- A starter template is a set of ordered training days. Each saved day remains an individual workout template in storage.
- Add one exercise per visit to the library.
- Use verified spelling corrections in the editor. Leave global renames and merging existing duplicates out of scope.

Keep completed workout snapshots and logged sets intact. The flow should work offline in both Classic and Bold.

## Local walkthrough

Run `npm run dev` and open Plans in a fresh browser profile for a clean start. After comparing three local prototypes, the user chose Variant A. The integrated editor uses real data.

- Try **Exercise library** before choosing a template. Search “DB row”, then create a new movement and choose a muscle group.
- Choose **Preview 2-day plan** for Full Body A/B or **Preview 3-day plan** for Push/Pull/Legs. Both use four movements per day as editable examples. These sample choices are open for review.
- Use **Start from scratch** to name a day and add exercises individually.

Saving adds days to the current database. Save and start workout also starts the selected day. Use a separate browser profile when evaluating sample plans.
