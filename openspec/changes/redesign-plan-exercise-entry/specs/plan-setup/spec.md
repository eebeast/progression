# Plan setup

## Purpose

Let users choose when to plan their first workout and edit a starter routine before it affects Today.

## ADDED Requirements

### Requirement: No automatic training days
The app SHALL start with zero planned days for users without existing or restored plans. Startup SHALL preserve existing plans and history. An empty list SHALL remain empty until the user chooses to add days.

#### Scenario: First visit
- **WHEN** a new local user or a new account with no imported data finishes onboarding
- **THEN** Today offers a way to set up a plan without assigning a workout
- **AND** the user can skip setup and continue using the app

#### Scenario: Last day removed
- **WHEN** the user removes their final active training day and reopens the app
- **THEN** no default days reappear and the exercise library and logged history remain available

#### Scenario: Existing user returns
- **WHEN** a user already has days saved locally or restored through sign-in
- **THEN** setup leaves their days, order, active workout and history intact

### Requirement: Optional starter templates
Plans SHALL offer an editable two-day template, an editable three-day template and a blank start. The user SHALL see the days and exercise counts before choosing. Browsing templates SHALL work offline and SHALL NOT activate a routine.

#### Scenario: Preview a template
- **WHEN** the user previews either starter
- **THEN** the editor opens a draft containing the advertised number of days with prefilled exercises, sets and reps
- **AND** the user can switch days and edit names, duration, exercise selection, order and prescriptions without losing earlier edits

#### Scenario: Change the selection
- **WHEN** the user discards their edited draft and previews another starter
- **THEN** the previous draft has no effect on Today and both starter templates retain their original contents

#### Scenario: Build from scratch
- **WHEN** the user chooses Start from scratch
- **THEN** they can name a day, add exercises from the library and create additional days without taking a starter template

### Requirement: Activate edited days
The user SHALL be able to save all draft days together or save and start the selected day. Each day SHALL have a name and at least one exercise. The editor SHALL retain the draft on failure and SHALL NOT start a workout after a failed save.

#### Scenario: Save for later
- **WHEN** a user edits both days of a two-day starter and chooses Save
- **THEN** both edited days appear in order in the active rotation and no session starts

#### Scenario: Start a selected day
- **WHEN** a user with no active workout edits the second day of a three-day starter and chooses Save and start workout
- **THEN** all three days are saved and one workout opens with the second day’s edited exercise list

#### Scenario: Keep previous days
- **WHEN** a user with an active plan previews a different starter
- **THEN** the app requires explicit confirmation before replacing the rotation and retains previous days and logged sessions

#### Scenario: Save fails
- **WHEN** a starter cannot be saved in full
- **THEN** no partial rotation becomes active, the app explains the failure and the user can retry without creating duplicate days
