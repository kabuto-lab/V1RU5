// src/core/mechanics/spread.ts
import type { VirusParams } from '../types';

export const trySpread = (args: {
  attacker: { owner: number; growth: number; isLatent: boolean };
  targetGrowth: number;
  attackerParams: VirusParams;
}): {
  success: boolean;
  newGrowth: number;  // 0.0–1.0
  newOwner?: number;  // ✅ добавлено — без этого stepSimulation сломается
} => {
  // Шанс по формуле из гайда: (aggression + stealth + 4) / 18 * 0.75
  const chance = (args.attackerParams.aggression + args.attackerParams.stealth + 0.4) / 1.8 * 0.75;
  const success = Math.random() < chance;

  if (!success) {
    return {
      success: false,
      newGrowth: args.targetGrowth / 255,
      newOwner: undefined
    };
  }

  // Новый рост: 25 + mutation*2 + stealth → в 0.0–1.0: 0.25 + m*0.02 + s*0.01
  const newGrowth = Math.min(
    1.0,
    0.25 +
    args.attackerParams.mutation * 0.02 +
    args.attackerParams.stealth * 0.01
  );

  return {
    success: true,
    newGrowth,
    newOwner: args.attacker.owner // ✅ вот это и было нужно
  };
};