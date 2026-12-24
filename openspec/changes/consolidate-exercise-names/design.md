# Design

## Context

Each browser database has its own exercise IDs. Signed-in writes must enter the sync queue.

## Goals / Non-Goals

Support a reviewed one-time operation per library. Avoid automatic migrations, fuzzy merges and unversioned SQL updates.

## Decisions

Group active definitions by reviewed name, muscle group and equipment. Prefer an existing canonical spelling, then the oldest compatible definition, breaking ties by ID. Keep archived definitions for audit. Preserve all assignments and measurements. Compare the reviewed snapshot with the current records inside the transaction. Batch large account operations using the existing sync mechanism.

## Risks / Trade-offs

A local backup cannot automatically reverse a synced merge. Verify the backup and intended account before applying. A count from the phone alone does not prove a completed cloud sync. Keep the temporary tool in a separate commit for removal after verification.
