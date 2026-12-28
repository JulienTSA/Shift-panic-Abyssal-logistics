import { describe, expect, it } from 'vitest';
import scenario01 from '../packages/content/scenarios/shift-01.json';
import {
  createInitialState,
  stepTurn,
  undoTurn,
  type Assignment,
} from '../packages/engine/src/index.js';

const sampleAssignments: Assignment[] = [
  { dockId: 'dock-1', crewId: 'hum-1', rigId: 'rig-shield', slot: '06:00' },
  { dockId: 'dock-2', crewId: 'hum-2', rigId: 'rig-forklift', slot: '08:30' },
];

describe('Shift Panic engine', () => {
  it('produit un journal déterministe pour un même seed', () => {
    const runA = stepTurn(
      stepTurn(createInitialState(scenario01, 42069), sampleAssignments),
      sampleAssignments
    );
    const runB = stepTurn(
      stepTurn(createInitialState(scenario01, 42069), sampleAssignments),
      sampleAssignments
    );

    expect(runA.auditLog).toEqual(runB.auditLog);
    expect(runA.slaScore).toBe(runB.slaScore);
  });

  it('restaure l’état et trace un UNDO_APPLIED', () => {
    const s0 = createInitialState(scenario01, 1337);
    const s1 = stepTurn(s0, sampleAssignments);
    const s2 = undoTurn(s1);

    expect(s2.turn).toBe(0);
    expect(s2.consumables).toBe(s0.consumables);
    expect(s2.panicLevel).toBe(s0.panicLevel);
    expect(s2.auditLog.at(-1)?.code).toBe('UNDO_APPLIED');
  });
});
