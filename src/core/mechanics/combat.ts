import type { CellState, VirusParams } from '../types';

const lerp = (min: number, max: number, t: number): number => min + (max - min) * t;

export const resolveCombat = (
  attacker: CellState,
  defender: CellState,
  attackerParams: VirusParams,
  defenderParams: VirusParams
): {
  winner: number;
  newGrowth: number;  // 0.0–1.0
  triggeredEffects: ('burst' | 'latency' | 'toxin')[];
} => {
  // Convert growth from 0-255 to 0.0-1.0
  const attGrowth = attacker.growth / 255;
  const defGrowth = defender.growth / 255;

  // Calculate attacker power
  const attackerPower =
    (attackerParams.aggression * 0.4 +
     attackerParams.mutation * 0.3 +
     attackerParams.toxinPayload * 0.2) *
    lerp(0.5, 2.5, attGrowth) *
    (1 + attackerParams.stealth * 0.1);

  // Calculate defender power
  const defenderPower =
    (defenderParams.defense * 0.5 +
     defenderParams.mutation * 0.3 +
     defenderParams.latency * 0.1) *
    lerp(0.4, 2.0, defGrowth) *
    (0.9 + defenderParams.stealth * 0.05);

  const attackerWins = attackerPower > defenderPower;
  const winner = attackerWins ? attacker.owner : defender.owner;
  const winnerParams = attackerWins ? attackerParams : defenderParams;

  // ✅ Исправлено: базовый рост при захвате (как в spread), а не наследование loserGrowth
  const newGrowth = Math.min(
    1.0,
    0.25 +                    // база: 25% (25/100)
    winnerParams.mutation * 0.02 +   // +2% за mutation (макс. +2%)
    winnerParams.stealth * 0.01      // +1% за stealth (макс. +1%)
  );
  
  // Check for triggered effects
  const triggeredEffects: ('burst' | 'latency' | 'toxin')[] = [];
  
  if (attackerWins && attackerParams.burstSize > 0.7) {
    triggeredEffects.push('burst');
  }
  
  return {
    winner,
    newGrowth,
    triggeredEffects
  };
};