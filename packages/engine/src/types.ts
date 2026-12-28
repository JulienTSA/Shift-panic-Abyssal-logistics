export type ShiftSlot = '06:00' | '08:30' | '10:45' | '12:00';

export type AuditCode =
  | 'RUN_STARTED'
  | 'SLOT_CLEARED'
  | 'PANIC_CONTACT'
  | 'STOCK_EMPTY'
  | 'UNDO_APPLIED';

export interface Assignment {
  dockId: string;
  crewId: string;
  rigId: string;
  slot: ShiftSlot;
}

export interface AuditEntry {
  turn: number;
  code: AuditCode;
  detail: string;
}

export interface SnapshotState {
  seed: number;
  turn: number;
  slaScore: number;
  panicLevel: number;
  consumables: number;
  assignments: Assignment[];
}

export interface ScenarioConfig {
  id: string;
  title: string;
  maxTurns: number;
  initialConsumables: number;
  initialPanic: number;
  panicThreshold: number;
  bufferRigId: string;
}

export interface GameState extends SnapshotState {
  scenarioId: string;
  maxTurns: number;
  panicThreshold: number;
  bufferRigId: string;
  history: SnapshotState[];
  auditLog: AuditEntry[];
}
