import type {
  BodyWeightEntry,
  Exercise,
  ExerciseLog,
  Feeling,
  Metric,
  Run,
  Settings,
  TemplateExercise,
  WorkoutSession,
  WorkoutTemplate,
} from '@/types';
import type { BackupImportReport } from '@/storage/legacyBackup';

/**
 * A minimal rxjs-style Observable so the storage seam has NO dependency on
 * Dexie (or any concrete backend). Dexie's `liveQuery(...)` returns a value that
 * is structurally compatible with this, and `useObservable` consumes it.
 */
export interface Subscription {
  unsubscribe(): void;
}

export interface Observer<T> {
  next: (value: T) => void;
  error?: (error: unknown) => void;
  complete?: () => void;
}

export interface Observable<T> {
  subscribe(observer: Observer<T>): Subscription;
}

export interface ImportOptions {
  preferences?: 'keep' | 'source';
  /** Automatic account merges can preserve the account copy instead of aborting. */
  conflicts?: 'error' | 'skip';
}
export interface ImportResult { skippedConflicts: number }

/** A synchronous, single-value Observable — handy for "no subscription yet" cases. */
export function of<T>(value: T): Observable<T> {
  return {
    subscribe(observer: Observer<T>): Subscription {
      observer.next(value);
      return { unsubscribe() {} };
    },
  };
}

/* ------------------------------ Input shapes ------------------------------ */

export interface NewSetInput {
  assignmentId?: string;
  sessionId: string;
  exerciseId: string;
  exerciseName: string;
  weight: number;
  reps: number;
  metric?: Metric;
  isWarmup?: boolean;
}

export interface NewRunInput {
  date: number;
  distanceKm: number;
  durationSeconds: number;
  notes?: string;
  feeling?: Feeling | null;
}

export interface NewBodyWeightInput {
  date: number;
  weight: number;
}

export interface TemplateInput {
  name: string;
  estimatedMinutes: number;
  exercises: TemplateExercise[];
}

export interface PlanDraft {
  days: (TemplateInput & { id?: string; updatedAt?: number })[];
  newExercises: Exercise[];
  /** Only for starter adoption. Confirm against the same active days the user saw. */
  replace?: { id: string; updatedAt: number }[];
  startIndex?: number;
}

/** Portable plan content: local exercise/template IDs never leave the device. */
export interface SharedPlanInput {
  name: string;
  estimatedMinutes?: number;
  exercises: {
    name: string;
    targetSets: number;
    targetRepRange: string;
    metric?: Metric;
  }[];
}

export interface SessionMeta {
  notes: string;
  feeling: Feeling | null;
}

export interface LastPerformed {
  session: WorkoutSession;
  sets: ExerciseLog[];
}

/**
 * The single seam every page/component depends on. Writes return Promises;
 * reactive reads return a backend-neutral Observable. No SQL/Dexie concepts
 * leak past this interface.
 */
export interface WorkoutRepository {
  // settings
  observeSettings(): Observable<Settings | undefined>;
  updateSettings(patch: Partial<Settings>): Promise<void>;
  ensureSeeded(): Promise<void>;

  // exercises (global library)
  exerciseMigrationData(): Promise<import('./exerciseMigration').MigrationData>;
  applyExerciseMigration(before: import('./exerciseMigration').MigrationData,
    choices: import('./exerciseMigration').NameChoice[]): Promise<void>;
  listExercises(): Promise<Exercise[]>;
  bulkCreateExercises(list: Exercise[]): Promise<void>;
  observeExercises(): Observable<Exercise[]>;
  createExercise(input: Pick<Exercise, 'name' | 'category' | 'primaryMuscle' | 'equipment' | 'separateHistory'>): Promise<string>;
  updateExercise(id: string, patch: Partial<Pick<Exercise, 'name' | 'category' | 'primaryMuscle' | 'equipment' | 'separateHistory' | 'archivedAt'>>): Promise<void>;
  previewExerciseMerge(sourceId: string, targetId: string): Promise<{ templates: number; sessions: number; sets: number }>;
  mergeExercises(sourceId: string, targetId: string): Promise<void>;

  // templates
  savePlanDraft(draft: PlanDraft): Promise<{ sessionId?: string }>;
  installFourDayPlan(): Promise<void>;
  installThreeDayPlan(): Promise<void>;
  observeTemplates(includeArchived?: boolean): Observable<WorkoutTemplate[]>;
  getTemplate(id: string): Promise<WorkoutTemplate | undefined>;
  observeTemplate(id: string): Observable<WorkoutTemplate | undefined>;
  createTemplate(input: TemplateInput): Promise<string>;
  duplicateTemplate(id: string): Promise<string>;
  updateTemplate(id: string, patch: TemplateInput): Promise<void>;
  deleteTemplate(id: string): Promise<void>;
  /** Persist a new program order: each id's `order` becomes its array index. */
  reorderTemplates(orderedIds: string[]): Promise<void>;
  /** Atomically append plan copies, reusing library exercises by name. */
  importPlans(plans: SharedPlanInput[]): Promise<void>;

  // sessions
  observeActiveSession(): Observable<WorkoutSession | null>;
  getActiveSession(): Promise<WorkoutSession | null>;
  getLastCompletedSession(): Promise<WorkoutSession | null>;
  observeCompletedSessions(): Observable<WorkoutSession[]>;
  observeSession(id: string): Observable<WorkoutSession | undefined>;
  startSession(template: WorkoutTemplate): Promise<string>;
  endSessionClock(id: string): Promise<void>;
  finishSession(id: string, meta: SessionMeta): Promise<void>;
  discardSession(id: string): Promise<void>;
  deleteSession(id: string): Promise<void>;
  addSessionExercise(id: string, exercise: TemplateExercise): Promise<void>;
  setRestTimer(id: string, endsAt: number | null): Promise<void>;

  // logs (sets)
  observeSessionLogs(sessionId: string): Observable<ExerciseLog[]>;
  observeAllLogs(): Observable<ExerciseLog[]>;
  /** Every logged set for an exercise's verified alias family; original IDs retained, oldest first. */
  observeExerciseLogs(exerciseId: string): Observable<ExerciseLog[]>;
  getLastPerformedSets(
    exerciseId: string,
    currentSessionId: string,
  ): Promise<LastPerformed | null>;
  addSet(input: NewSetInput): Promise<void>;
  updateSet(id: string, data: Partial<Pick<ExerciseLog, 'weight' | 'reps' | 'isWarmup'>>): Promise<void>;
  deleteSet(id: string): Promise<void>;
  /** Persist a new set order (ids in display order) by renumbering the sets. */
  reorderSets(orderedIds: string[]): Promise<void>;

  // runs
  observeRuns(): Observable<Run[]>;
  createRun(input: NewRunInput): Promise<void>;
  updateRun(
    id: string,
    patch: Partial<Pick<Run, 'date' | 'distanceKm' | 'durationSeconds' | 'notes' | 'feeling'>>,
  ): Promise<void>;
  deleteRun(id: string): Promise<void>;

  // body weight
  observeBodyWeights(): Observable<BodyWeightEntry[]>;
  addBodyWeight(input: NewBodyWeightInput): Promise<void>;
  updateBodyWeight(
    id: string,
    patch: Partial<Pick<BodyWeightEntry, 'date' | 'weight'>>,
  ): Promise<void>;
  deleteBodyWeight(id: string): Promise<void>;

  // backup
  exportData(): Promise<void>;
  inspectImport(file: File): Promise<BackupImportReport>;
  importData(file: File, options?: ImportOptions): Promise<ImportResult>;
}
