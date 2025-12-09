// src/core/mechanics/burst.ts
import type { CellState, VirusParams } from '../types';

export type BurstDelta = {
  cellIndex: number;
  newOwner: number;
  newGrowth: number;     // 0–255
  newCooldown: number;
  newLatent: number;
};

export const applyBurst = (args: {
  sourceCell: CellState;
  sourceParams: VirusParams;
  orthoNeighbors: { cellIndex: number; cell: CellState }[];
}): {
  newGrowthForSource: number;  // 0.0–1.0
  died: boolean;
  deltas: BurstDelta[];
} => {
  const { sourceCell, sourceParams, orthoNeighbors } = args;
  const { owner, growth } = sourceCell;

  const affectedCount = Math.min(orthoNeighbors.length, Math.floor(4 * sourceParams.burstSize));
  const deltas: BurstDelta[] = [];

  for (let i = 0; i < affectedCount; i++) {
    const { cellIndex, cell } = orthoNeighbors[i];

    if (cell.owner === 0) {
      // Захват пустой клетки — базовый рост
      deltas.push({
        cellIndex,
        newOwner: owner,
        newGrowth: Math.min(255, 64 + sourceParams.mutation * 32 + sourceParams.stealth * 16),
        newCooldown: 0,
        newLatent: 0
      });
    } else if (cell.owner !== owner) {
      // Урон от токсина: toxinPayload * 0.3 * (growth / 100) → в 0–255: * 2.55
      const toxinDamage = sourceParams.toxinPayload * (growth / 255) * 0.3 * 255;
      const newGrowth = Math.max(0, cell.growth - toxinDamage);

      deltas.push({
        cellIndex,
        newOwner: newGrowth <= 0 ? owner : cell.owner,
        newGrowth,
        newCooldown: newGrowth <= 0 ? 0 : cell.burstCooldown,
        newLatent: newGrowth <= 0 ? 0 : (cell.isLatent ? 1 : 0)
      });
    }
  }

  // Источник после взрыва
  const died = sourceParams.burstSize > 0.7 && Math.random() < 0.3;
  const newGrowthForSource = died
    ? 0.0
    : Math.min(1.0, 0.15 + sourceParams.latency * 0.1);

  return { newGrowthForSource, died, deltas };
};