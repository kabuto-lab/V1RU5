// Web Worker for game simulation (VYRUS v3)
/// <reference lib="webworker" />

import { initBattleState } from '../core/utils/initBattleState';
import { stepSimulation } from '../core/stepSimulation';
import type { VirusParams } from '../core/types';

// Grid state
let gridBuffers: {
  owners: Uint8Array;
  growths: Uint8Array;
  burstCooldowns: Uint8Array;
  latentFlags: Uint8Array;
} | null = null;

let activeCells: Set<number> = new Set();
let playerParams: VirusParams[] = [];
let width: number = 128;
let height: number = 128;

// Fixed timestep
const Δt = 1 / 30;

// Listen for messages from main thread
self.onmessage = function (e: MessageEvent) {
  switch (e.data.type) {
    case 'INIT': {
      const { playerParamSets, gridSize } = e.data;
      width = gridSize?.width || 128;
      height = gridSize?.height || 128;

      // Convert UI parameters [0..10] → [0.0..1.0]
      const normalizedParams = playerParamSets.map((p: Record<string, number>) => ({
        mutation: Math.max(0, Math.min(1, (p.mutation ?? 0) / 10)),
        aggression: Math.max(0, Math.min(1, (p.aggression ?? 0) / 10)),
        defense: Math.max(0, Math.min(1, (p.defense ?? 0) / 10)),
        energy: Math.max(0, Math.min(1, (p.energy ?? 0) / 10)),
        stealth: Math.max(0, Math.min(1, (p.stealth ?? 0) / 10)),
        burstSize: Math.max(0, Math.min(1, (p.burstSize ?? 0) / 10)),
        hostRange: Math.max(0, Math.min(1, (p.hostRange ?? 0) / 10)),
        latency: Math.max(0, Math.min(1, (p.latency ?? 0) / 10)),
        hijackEfficiency: Math.max(0, Math.min(1, (p.hijackEfficiency ?? 0) / 10)),
        toxinPayload: Math.max(0, Math.min(1, (p.toxinPayload ?? 0) / 10)),
      }));

      const { gridBuffers: buffers, playerParams: params, activeCells: cells } =
        initBattleState(normalizedParams, { width, height });

      gridBuffers = buffers;
      playerParams = params;
      activeCells = cells;
      break;
    }

    case 'STEP': {
      if (!gridBuffers) return;

      const result = stepSimulation(
        Δt,
        gridBuffers,
        activeCells,
        playerParams,
        width,
        height
      );

      // Transfer buffers to main thread
      self.postMessage(result, [
        result.buffers.owners,
        result.buffers.growths,
        result.buffers.burstCooldowns,
        result.buffers.latentFlags,
      ]);

      // Update local state
      gridBuffers = {
        owners: new Uint8Array(result.buffers.owners),
        growths: new Uint8Array(result.buffers.growths),
        burstCooldowns: new Uint8Array(result.buffers.burstCooldowns),
        latentFlags: new Uint8Array(result.buffers.latentFlags),
      };
      activeCells = new Set(result.activeCells);
      break;
    }

    case 'STOP': {
      gridBuffers = null;
      activeCells = new Set();
      playerParams = [];
      break;
    }
  }
};