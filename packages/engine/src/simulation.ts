import { createSeededRng } from './rng.js';
import type {
  Assignment,
  GameState,
  ScenarioConfig,
  SnapshotState,
} from './types.js';

const MAX_HISTORY = 20;

function cloneSnapshot(state: SnapshotState): SnapshotState {
  return {
    seed: state.seed,
    turn: state.turn,
    slaScore: state.slaScore,
    panicLevel: state.panicLevel,
    consumables: state.consumables,
    assignments: state.assignments.map((a) => ({ ...a })),
  };
}

export function createInitialState(
  scenario: ScenarioConfig,
  seed: number
): GameState {
  return {
    scenarioId: scenario.id,
    maxTurns: scenario.maxTurns,
    panicThreshold: scenario.panicThreshold,
    bufferRigId: scenario.bufferRigId,
    seed,
    turn: 0,
    slaScore: 100,
    panicLevel: scenario.initialPanic,
    consumables: scenario.initialConsumables,
    assignments: [],
    history: [],
    auditLog: [
      {
        turn: 0,
        code: 'RUN_STARTED',
        detail: `Scénario ${scenario.id} lancé (seed=${seed})`,
      },
    ],
  };
}

export function stepTurn(
  state: GameState,
  nextAssignments: Assignment[]
): GameState {
  const rng = createSeededRng(state.seed + state.turn * 7919);
  const breakdownRoll = rng();

  const snapshot = cloneSnapshot(state);
  const history = [...state.history.slice(-(MAX_HISTORY - 1)), snapshot];

  const hasDirectContact = nextAssignments.some(
    (a) => a.crewId.startsWith('hum-') && a.rigId !== state.bufferRigId
  );
  const breakdownPenalty = breakdownRoll < 0.15 ? 8 : 0;
  const panicDelta = hasDirectContact ? 25 + breakdownPenalty : -6;
  const panicLevel = Math.max(0, Math.min(100, state.panicLevel + panicDelta));

  const consumablesUsed = nextAssignments.length;
  const consumables = Math.max(0, state.consumables - consumablesUsed);

  const isOverPanic = panicLevel >= state.panicThreshold;
  const isOutOfStock = consumables === 0 && consumablesUsed > 0;
  const slaDelta = isOverPanic || isOutOfStock ? -20 : 12;

  const turn = state.turn + 1;
  const code = isOutOfStock
    ? 'STOCK_EMPTY'
    : hasDirectContact
      ? 'PANIC_CONTACT'
      : 'SLOT_CLEARED';

  return {
    ...state,
    turn,
    slaScore: state.slaScore + slaDelta,
    panicLevel,
    consumables,
    assignments: nextAssignments.map((a) => ({ ...a })),
    history,
    auditLog: [
      ...state.auditLog,
      {
        turn,
        code,
        detail: `panique=${panicLevel}%, stock=${consumables}, sla=${state.slaScore + slaDelta}`,
      },
    ],
  };
}

export function undoTurn(state: GameState): GameState {
  if (state.history.length === 0) {
    return state;
  }

  const previous = state.history[state.history.length - 1];
  const remainingHistory = state.history.slice(0, -1);

  return {
    ...state,
    ...cloneSnapshot(previous),
    history: remainingHistory,
    auditLog: [
      ...state.auditLog,
      {
        turn: previous.turn,
        code: 'UNDO_APPLIED',
        detail: `Rollback vers le créneau ${previous.turn}`,
      },
    ],
  };
}
