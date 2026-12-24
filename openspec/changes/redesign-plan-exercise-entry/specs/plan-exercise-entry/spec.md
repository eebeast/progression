# Plan exercise entry

## Purpose

Let lifters build one training day at a time, find saved movements despite spelling differences and review each exercise before adding it.

## ADDED Requirements

### Requirement: Built-in exercises independent of plans
The app SHALL provide a searchable offline library of common exercises with muscle groups before the user chooses a template or creates a day. Each starter movement SHALL be available from the built-in library. Using a built-in exercise SHALL reuse its category.

#### Scenario: Browse without a routine
- **WHEN** a new user opens the library without any plans
- **THEN** they can browse Chest, Legs, Back, Shoulder, Core, Arms and Compound and search the catalog
- **AND** browsing does not create a training day or log a workout

#### Scenario: Add a built-in exercise
- **WHEN** the user selects Barbell Bench Press for a day
- **THEN** the editor shows Chest and goes straight to sets and reps or time

### Requirement: Compact training day
The editor SHALL show the day name, estimated duration, exercise count and an ordered list of exercises. Each row SHALL show its name, category when known, sets and reps or seconds. Add exercise SHALL be reachable above the list.

#### Scenario: Review a long day
- **WHEN** a user opens Push on a phone in Classic or Bold
- **THEN** the user can open Add exercise without scrolling past the existing exercises
- **AND** tapping a row opens only that exercise’s details

#### Scenario: Edit the order
- **WHEN** the user changes a timed exercise to three sets of 30 seconds and moves it up one position
- **THEN** its new position shows 3 × 30 s and the other exercises keep their settings

### Requirement: Searchable exercise library
Add exercise SHALL open a separate library for the selected day. It SHALL support offline search and category filtering, prioritize saved movements and identify where each movement is used. It SHALL work when the Exercises navigation tab is hidden.

#### Scenario: Search by shorthand
- **WHEN** the user searches for “DB row” within Back
- **THEN** matching dumbbell rows appear with their names, categories and equipment when known
- **AND** the user chooses the movement before any change to the day

#### Scenario: Recognize a spelling variant
- **WHEN** the user searches for “Incline Barebell Press” or “Incline Barbell Press”
- **THEN** both searches find the same compatible movement displayed as “Incline Barbell Press”
- **AND** selecting the existing exercise preserves its history link

#### Scenario: Repeat an exercise deliberately
- **WHEN** the user selects a movement marked “Already in this day”
- **THEN** the user can edit the existing entry or explicitly add another occurrence with independent sets and reps
- **AND** both occurrences refer to the same exercise

### Requirement: Review before adding
The editor SHALL let the user review one exercise at a time, set the number of sets, choose reps or time, and enter a value or range. Only Add to day SHALL append the exercise to the draft.

#### Scenario: Add one movement
- **WHEN** the user chooses a movement and confirms three sets of 8–12 reps
- **THEN** the editor returns to the same day with one new row showing 3 × 8–12

#### Scenario: Cancel a selection
- **WHEN** the user leaves the library or cancels an exercise before confirming
- **THEN** all previous draft changes remain intact and no new exercise is saved

### Requirement: Custom exercises and identity
The library SHALL offer Create custom exercise with a plain name field and a required muscle group (category). It SHALL present possible matches for review and preserve distinct movements. A spelling match alone MUST NOT merge, rename or reassign saved records.

#### Scenario: Create a movement before choosing a template
- **WHEN** the user enters a custom name in the standalone library
- **THEN** saving is unavailable until they select a muscle group
- **AND** after saving, the exercise is available for any day without needing to enter its category again
- **AND** removing it from a day keeps it in the library

#### Scenario: No matches
- **WHEN** the search has no results and the user chooses Create custom exercise
- **THEN** the search text appears as an editable name and the user must provide a nonblank name and category to continue

#### Scenario: Similar names with separate histories
- **WHEN** saved exercises have similar names but different equipment, categories or explicitly separate histories
- **THEN** the user can choose the appropriate saved exercise or confirm a distinct movement
- **AND** the editor keeps their histories separate

### Requirement: Save a training day
Save SHALL preserve the order and settings of a named day containing at least one exercise. The editor SHALL keep unsaved edits available if saving fails.

#### Scenario: Update an active workout
- **WHEN** the user saves edits to a day with a matching in-progress workout
- **THEN** the active workout reflects the revised plan while completed workout snapshots and previously logged sets remain unchanged

#### Scenario: Retry a failed save
- **WHEN** saving fails after a new exercise was created
- **THEN** the user sees an error and can retry with the same draft without creating a duplicate exercise
