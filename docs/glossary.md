# Domain glossary

Use these names in code reviews, PRDs and issue descriptions. User-facing names
can differ from legacy module names.

| Term | Meaning |
| --- | --- |
| Today | The workout-start/rotation screen at the root route; also entry point for runs and weight |
| Dashboard | Charts, categories, streaks and calendar; legacy modules may be named Activity or Analytics |
| Logbook | Dated workout, run and weight records; legacy routes/modules retain History names |
| Exercise | A reusable movement definition with stable ID, category and optional metadata |
| Exercise alias | A verified catalog name variant for the same movement; compatible exercise IDs share a read-only history view while saved IDs and set references remain unchanged |
| Exercise family | The set of exercise IDs grouped by verified movement identity for read-only history; category differences do not split a family, while equipment and user-declared distinct movements do |
| Canonical exercise category | The verified catalog category used to classify every set in a catalog exercise family in category charts |
| Exercise reuse | Choosing an existing exercise ID for a new plan assignment; requires an unambiguous match with compatible category and equipment, independently of read-only history grouping |
| Exercise merge | A user-confirmed operation that first creates a successful backup, then changes future plan assignments, active session snapshots and existing set references from one exercise ID to another, and archives the source with a merge audit |
| Exercise category | One organizational bucket: Chest, Legs, Back, Shoulder, Core, Arms or Compound |
| Compound | An app navigation bucket for configured lifts such as deadlift/overhead press; not an anatomical muscle group |
| Shared catalog | Proposed maintainer-published reference categories, presets and aliases; does not contain user workout records and is not implemented as a shared database |
| Catalog release | One complete immutable published version of shared reference data |
| Category ID | A durable category identity independent of its display label; proposed replacement for label-only references |
| Exercise preset | A shared reference movement and its default category; separate from each user's exercise definition |
| Preset binding | A reference linking a user exercise to an unambiguous shared preset without changing its identity |
| Category assignment | The category selected for a user exercise, including whether it is a user choice, known catalog default or preserved legacy value |
| Category override | A user's category choice for their own exercise; takes precedence over a preset default |
| Catalog snapshot | A complete release copied locally for consistent offline lookup and display |
| Retired definition | A category/preset no longer suggested for new selection but retained for historical and offline references |
| Reconciliation candidate | An uncertain legacy mapping needing review, rather than permission to rewrite stored meaning |
| Plan / workout template | One named training day with ordered exercise assignments and prescriptions; “template” is the legacy code and storage term |
| Training program | A user's active set of training days and their rotation order |
| Starter routine | An editable proposed set of training days offered before the user saves them; “starter template” is a legacy term |
| Assignment | A particular placement of an exercise within a plan/session; repeated placements can share exercise ID but have distinct assignment IDs |
| Prescription | Planned sets, rep/time range and ordering; not a performed result |
| Rotation | The ordered loop of active training days used to select the next day; any active day can also be started directly |
| Workout session | One occurrence of a training day, with date/status and an ordered plan snapshot; edits to its source plan update the snapshot while active |
| Completed workout | A finished workout session with a fixed final plan snapshot; completed sessions supply workout history and category load charts |
| Set / exercise log | One performed set recorded within a workout session, with weight, reps or seconds, order and timestamp |
| Timed set | A set with time metric; seconds occupy the existing reps field |
| Warm-up | A recorded set excluded from working-set targets, records and load charts |
| Working set | A logged set not marked warm-up |
| Personal record | The heaviest logged working-set weight, then reps at that weight; computed live |
| Top sets | Distinct best recorded weight/reps combinations with their dates |
| Recorded load | A stored set's actual weight; never estimated 1RM or a projection |
| Category load | The heaviest recorded working-set load in a category across completed history |
| All history | All completed recorded sessions, independently of dashboard date/exercise filters |
| Run | A dated distance/time record, optionally with notes/feeling |
| Body-weight entry | A dated entered weight; historical per-entry units are not available |
| Adult BMI | A live height/weight screening calculation using CDC adult 20+ categories; not an individual diagnosis |
| Streak | Consecutive active calendar weeks or days derived from completed workouts and runs |
| Local-only data | Records stored in the original browser database without a signed-in account |
| Account data | Records in a browser database partitioned by Supabase project and account identity |
| Local-history merge | Automatic copy of missing original local records into the signed-in account; differing ID collisions are skipped/reported |
| Outbox | Locally persisted operations awaiting server acknowledgement |
| Operation | An immutable-ID atomic group of versioned entity mutations |
| Revision / version | Server-accepted entity version used to detect concurrent edits |
| Receipt | Server record making retries of an identical operation idempotent |
| Change journal / cursor | Ordered account changes and the client's last consumed position |
| Tombstone | A versioned deletion marker; prevents older records from being resurrected |
| Conflict | Competing versioned changes requiring an explicit local/cloud choice |
| Backup | Export of records; a recovery export can also retain sync intent/versions/conflicts |
| Reconciliation | ID/value/reference comparison of source and destination, beyond approximate row counts |
| PWA update | Replacement application shell installed through a deferred user-visible update flow |
