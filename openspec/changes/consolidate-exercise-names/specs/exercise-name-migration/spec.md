# Reviewed exercise name migration

## Purpose

Consolidate known spelling variants across a user's library and workout records without losing logged facts.

## ADDED Requirements

### Requirement: Preview every exercise family
The tool SHALL offer deterministic suggestions for verified aliases, permit manual corrections for other movements, and show source and target IDs and affected record counts before applying changes.

#### Scenario: Ambiguous exercise name
- **WHEN** the library includes Bareballs Press, Barbell Press and Barbell Bench Press
- **THEN** the first two can share Barbell Press and the bench press stays separate until explicitly mapped

#### Scenario: Other movement families
- **WHEN** a user previews Dumbell Curl and Dumbbell Curl
- **THEN** compatible entries share one destination and explicitly distinct entries remain separate

### Requirement: Preserve history during a reviewed migration
The tool SHALL require backup and confirmation and apply the changes only to the current library. It SHALL preserve every set, its ID, assignment, metric, timestamps, repetitions and weight. It SHALL keep incompatible equipment, categories and explicitly separate movements apart.

#### Scenario: A duplicate is consolidated
- **WHEN** a user confirms a reviewed compatible group
- **THEN** all corresponding day assignments, workout snapshots and set references use the selected exercise name and ID
- **AND** duplicate definitions are archived with a merge audit and a second preview makes no further changes for that group

#### Scenario: Stale or unsafe preview
- **WHEN** a user tries to apply a stale preview, has an active workout or has outstanding account sync changes
- **THEN** the operation fails without changing any records

### Requirement: Temporary operation
The migration MUST run only on request and remain removable without a rollback of the records.

#### Scenario: Normal startup
- **WHEN** the app opens without a migration request
- **THEN** startup never runs this cleanup
