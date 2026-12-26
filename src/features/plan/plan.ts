import { addDays, type LocalDay } from '@/shared/dates/localDay';
import type { Closing } from '@/shared/repositories/plansRepo';
import { ungroupSingles } from '@/shared/supersets/supersets';
import type {
  LockedPlan,
  Plan,
  PlanDraft,
  PlanExercise,
  PlanSession,
  PlanStatus,
} from '@/shared/types/plan';

const isBlankSession = ({ name, exercises }: PlanSession) => !name && exercises.length === 0;

/** The sessions with something in them. The others were opened and left empty. */
export const usedSessions = ({ sessions }: { sessions: PlanSession[] }) =>
  sessions.filter((session) => !isBlankSession(session));

/** A draft that was opened and left empty. */
export const isBlank = (plan: Plan) =>
  plan.status === 'draft' &&
  !plan.name &&
  !plan.startDate &&
  !plan.estimatedEndDate &&
  Object.values(plan.goals ?? {}).every((goal) => goal === undefined) &&
  usedSessions(plan).length === 0;

const position: Record<PlanStatus, number> = {
  active: 0,
  scheduled: 1,
  draft: 1,
  finished: 2,
  canceled: 2,
};

/** The active plan, the next one, and the closed ones from the newest to the oldest. */
export function sortPlans(plans: Plan[]): Plan[] {
  const ended = (plan: Plan) => ('endDate' in plan && plan.endDate) || '';
  return plans
    .filter((plan) => !isBlank(plan))
    .sort((a, b) => position[a.status] - position[b.status] || ended(b).localeCompare(ended(a)));
}

/** Adds a session, unless there is an empty one to use. */
export function addSession(plan: PlanDraft, id: string): { plan: PlanDraft; sessionId: string } {
  const blank = plan.sessions.find(isBlankSession);
  if (blank) return { plan, sessionId: blank._id };
  return {
    plan: { ...plan, sessions: [...plan.sessions, { _id: id, exercises: [] }] },
    sessionId: id,
  };
}

export const removeSession = (plan: PlanDraft, id: string): PlanDraft => ({
  ...plan,
  sessions: plan.sessions.filter(({ _id }) => _id !== id),
});

function editSession(
  plan: PlanDraft,
  id: string,
  edit: (session: PlanSession) => PlanSession,
): PlanDraft {
  return {
    ...plan,
    sessions: plan.sessions.map((session) => (session._id === id ? edit(session) : session)),
  };
}

export const renameSession = (plan: PlanDraft, id: string, name: string | undefined) =>
  editSession(plan, id, (session) => ({ ...session, name }));

/** Adds an exercise to a session, or changes how it is counted if it is already there. */
export const putExercise = (plan: PlanDraft, sessionId: string, exercise: PlanExercise) =>
  editSession(plan, sessionId, (session) => {
    const isSame = (other: PlanExercise) => other.exerciseId === exercise.exerciseId;
    return {
      ...session,
      exercises: session.exercises.some(isSame)
        ? session.exercises.map((other) =>
            // Changing how it is counted does not take it out of its superset.
            isSame(other) ? { ...exercise, supersetId: other.supersetId } : other,
          )
        : [...session.exercises, exercise],
    };
  });

export const removeExercise = (plan: PlanDraft, sessionId: string, exerciseId: string) =>
  editSession(plan, sessionId, (session) => ({
    ...session,
    exercises: ungroupSingles(session.exercises.filter((other) => other.exerciseId !== exerciseId)),
  }));

/** Groups exercises to do them together. They move to the place of the first one. */
export const groupExercises = (
  plan: PlanDraft,
  sessionId: string,
  exerciseIds: string[],
  supersetId: string,
) =>
  editSession(plan, sessionId, (session) => {
    const isChosen = ({ exerciseId }: PlanExercise) => exerciseIds.includes(exerciseId);
    const chosen = session.exercises
      .filter(isChosen)
      .map((exercise) => ({ ...exercise, supersetId }));
    const exercises = session.exercises.flatMap((exercise) =>
      exercise.exerciseId === chosen[0]?.exerciseId ? chosen : isChosen(exercise) ? [] : [exercise],
    );
    return { ...session, exercises: ungroupSingles(exercises) };
  });

export const ungroup = (plan: PlanDraft, sessionId: string, supersetId: string) =>
  editSession(plan, sessionId, (session) => ({
    ...session,
    exercises: session.exercises.map((exercise) =>
      exercise.supersetId === supersetId ? { ...exercise, supersetId: undefined } : exercise,
    ),
  }));

export const endsBeforeStart = (start: LocalDay, end: LocalDay | undefined) =>
  end !== undefined && end < start;

export type Missing = 'name' | 'end' | 'dates' | 'sessions' | 'sessionNames' | 'exercises';

/** What a draft needs before it can start. */
export function missingIn(plan: PlanDraft, today: LocalDay): Missing[] {
  const sessions = usedSessions(plan);
  const missing: Record<Missing, boolean> = {
    name: !plan.name,
    end: !plan.estimatedEndDate,
    dates: endsBeforeStart(plan.startDate ?? today, plan.estimatedEndDate),
    sessions: sessions.length === 0,
    sessionNames: sessions.some(({ name }) => !name),
    exercises: sessions.some(({ exercises }) => exercises.length === 0),
  };
  return (Object.keys(missing) as Missing[]).filter((each) => missing[each]);
}

/** Locks a complete draft: active now, or scheduled if it starts later. */
export function startPlan(plan: Plan, today: LocalDay): Plan {
  if (plan.status !== 'draft') throw new Error('Only a draft can start');
  const startDate = plan.startDate ?? today;
  return {
    ...plan,
    status: startDate > today ? 'scheduled' : 'active',
    startDate,
    endDate: null,
    sessions: usedSessions(plan),
    // Saving it checks that nothing is missing.
  } as LockedPlan;
}

/** Unlocks a plan that has not started, to change it. */
export function backToDraft(plan: Plan, today: LocalDay): PlanDraft {
  if (plan.status !== 'scheduled' || plan.startDate <= today)
    throw new Error('Only a plan that has not started can go back');
  const { endDate: _none, ...rest } = plan;
  return { ...rest, status: 'draft' };
}

/** Whether a plan that starts that day begins before the active one was going to end. */
export const overlaps = (active: LockedPlan, start: LocalDay) => start <= active.estimatedEndDate;

/** The day the active plan would finish to make room. Null if that is before it started. */
export function finishDay(active: LockedPlan, start: LocalDay): LocalDay | null {
  const day = addDays(start, -1);
  return day >= active.startDate ? day : null;
}

/** The day the active plan finishes because another one is scheduled after it. */
export function replacedOn(plans: Plan[]): LocalDay | undefined {
  const next = plans.find(({ status }) => status === 'scheduled');
  return next?.startDate && addDays(next.startDate, -1);
}

/** What to save in the active plan now. Nothing if it stays active until the new one starts. */
export function closeNow(
  choice: Closing['status'],
  start: LocalDay,
  today: LocalDay,
): Closing | undefined {
  if (choice === 'canceled') return { status: 'canceled', endDate: today };
  return start > today ? undefined : { status: 'finished', endDate: addDays(start, -1) };
}

/** Whether the active plan passed its estimated end and nothing is going to replace it. */
export const isOverdue = (plan: Plan, plans: Plan[], today: LocalDay) =>
  plan.status === 'active' && plan.estimatedEndDate < today && !replacedOn(plans);
