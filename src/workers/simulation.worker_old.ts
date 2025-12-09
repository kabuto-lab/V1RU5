// Web Worker for game simulation
importScripts();

// Grid state
let owners: Uint8Array;
let growths: Uint8Array;
let burstCooldowns: Uint8Array;
let latentFlags: Uint8Array;
let width: number;
let height: number;
let playerParams: Array<any>;
let activeCells: Set<number>;

// Fixed timestep
const Δt = 1/30;

// Utility functions
const lerp = (min: number, max: number, t: number): number => min + (max - min) * t;

// Initialize grid and set up starting positions
function initGrid(initData: any) {
  width = initData.width || 128;
  height = initData.height || 128;
  const cellCount = width * height;
  
  // Allocate buffers
  const buffer = new ArrayBuffer(cellCount * 4); // 4 arrays of Uint8Array
  owners = new Uint8Array(buffer, 0, cellCount);
  growths = new Uint8Array(buffer, cellCount, cellCount);
  burstCooldowns = new Uint8Array(buffer, cellCount * 2, cellCount);
  latentFlags = new Uint8Array(buffer, cellCount * 3, cellCount);
  
  // Convert player parameters from 0-10 to 0.0-1.0
  playerParams = initData.playerParamSets.map((paramSet: Record<string, number>) => {
    return {
      mutation: Math.max(0, Math.min(1, (paramSet['mutation'] ?? 0) / 10)),
      aggression: Math.max(0, Math.min(1, (paramSet['aggression'] ?? 0) / 10)),
      defense: Math.max(0, Math.min(1, (paramSet['defense'] ?? 0) / 10)),
      energy: Math.max(0, Math.min(1, (paramSet['energy'] ?? 0) / 10)),
      stealth: Math.max(0, Math.min(1, (paramSet['stealth'] ?? 0) / 10)),
      burstSize: Math.max(0, Math.min(1, (paramSet['burstSize'] ?? 0) / 10)),
      hostRange: Math.max(0, Math.min(1, (paramSet['hostRange'] ?? 0) / 10)),
      latency: Math.max(0, Math.min(1, (paramSet['latency'] ?? 0) / 10)),
      hijackEfficiency: Math.max(0, Math.min(1, (paramSet['hijackEfficiency'] ?? 0) / 10)),
      toxinPayload: Math.max(0, Math.min(1, (paramSet['toxinPayload'] ?? 0) / 10))
    };
  });

  // Define starting positions with 16-cell offset
  const startPositions = [
    { x: 16, y: 16 },                           // Player 1 top-left
    { x: width - 17, y: 16 },                   // Player 2 top-right
    { x: 16, y: height - 17 },                  // Player 3 bottom-left
    { x: width - 17, y: height - 17 }           // Player 4 bottom-right
  ];

  // Set initial state for starting positions
  activeCells = new Set<number>();
  
  for (let playerIdx = 0; playerIdx < 4; playerIdx++) {
    const { x, y } = startPositions[playerIdx];
    const cellIndex = y * width + x;
    
    owners[cellIndex] = playerIdx + 1;  // Players are numbered 1-4
    growths[cellIndex] = 100;           // Initial growth value
    burstCooldowns[cellIndex] = 0;      // No cooldown initially
    latentFlags[cellIndex] = 0;         // Not latent initially
    
    activeCells.add(cellIndex);
  }
}

function applyBurst(
  x: number,
  y: number,
  owner: number,
  growth: number,
  params: any,
  events: Array<{ type: 'burst' | 'combat'; x: number; y: number; cellIndex: number }>
) {
  const cellIndex = y * width + x;
  
  // Set burst cooldown (240 ticks)
  burstCooldowns[cellIndex] = 240;
  
  // Reduce growth after burst
  growths[cellIndex] = Math.max(0, Math.floor(growth * 0.3)); // Keep 30% of growth after burst
  
  // Spread to 4 surrounding cells (orthogonal only)
  const directions = [
    [-1, 0], [1, 0], [0, -1], [0, 1]
  ];
  
  const affectedCount = Math.floor(4 * params.burstSize);
  let affected = 0;
  
  for (const [dx, dy] of directions) {
    if (affected >= affectedCount) break;
    
    const nx = x + dx;
    const ny = y + dy;
    
    if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
    
    const neighborIndex = ny * width + nx;
    const neighborOwner = owners[neighborIndex];
    
    if (neighborOwner === 0) {
      // Take over empty cell
      owners[neighborIndex] = owner;
      growths[neighborIndex] = Math.floor(growth * 0.7); // 70% of original growth
      burstCooldowns[neighborIndex] = 0; // Reset cooldown
      latentFlags[neighborIndex] = 0; // Reset latency
      activeCells.add(neighborIndex);
      events.push({ type: 'burst', x: nx, y: ny, cellIndex: neighborIndex });
    } else if (neighborOwner !== owner) {
      // Combat if different owner
      const toxEffect = params.toxinPayload * growth * 0.5;
      growths[neighborIndex] = Math.max(0, growths[neighborIndex] - toxEffect);
      
      if (growths[neighborIndex] <= 0) {
        // Take over if neighbor destroyed
        owners[neighborIndex] = owner;
        growths[neighborIndex] = Math.floor(growth * 0.3); // 30% of original growth
        burstCooldowns[neighborIndex] = 0; // Reset cooldown
        latentFlags[neighborIndex] = 0; // Reset latency
        activeCells.add(neighborIndex);
        events.push({ type: 'combat', x: nx, y: ny, cellIndex: neighborIndex });
      } else {
        events.push({ type: 'combat', x: nx, y: ny, cellIndex: neighborIndex });
      }
    }
    
    affected++;
  }
}

function trySpread(
  srcX: number,
  srcY: number,
  dstX: number,
  dstY: number,
  events: Array<{ type: 'burst' | 'combat' | 'spread'; x: number; y: number; cellIndex: number }>
) {
  const srcIndex = srcY * width + srcX;
  const dstIndex = dstY * width + dstX;
  
  const srcOwner = owners[srcIndex];
  const dstOwner = owners[dstIndex];
  
  if (srcOwner === 0) return;
  
  const srcParams = playerParams[srcOwner - 1];
  
  if (dstOwner === 0) {
    // Spread to empty cell
    const spreadChance = (srcParams.aggression + srcParams.stealth + 0.4) / 1.8 * 0.75;
    if (Math.random() < spreadChance) {
      // Calculate how much growth to transfer
      const transferAmount = Math.min(Math.floor(growths[srcIndex] * 0.2), 255 - growths[dstIndex]);
      if (transferAmount > 0) {
        growths[srcIndex] = Math.max(0, growths[srcIndex] - transferAmount);
        growths[dstIndex] = Math.min(255, growths[dstIndex] + transferAmount);
        owners[dstIndex] = srcOwner;
        activeCells.add(dstIndex);
        events.push({ type: 'spread', x: dstX, y: dstY, cellIndex: dstIndex });
      }
    }
  } else if (dstOwner !== srcOwner) {
    // Combat between different owners
    // Attacker's aggression vs defender's defense
    const attackPower = srcParams.aggression * growths[srcIndex];
    const defensePower = playerParams[dstOwner - 1].defense * growths[dstIndex];
    const toxPower = srcParams.toxinPayload * growths[srcIndex] * 0.5;
    
    if (attackPower > defensePower) {
      // Partial takeover attempt
      const damage = toxPower;
      growths[dstIndex] = Math.max(0, growths[dstIndex] - damage);
      
      if (growths[dstIndex] <= 0) {
        // Successful takeover
        const capturedGrowth = Math.min(Math.floor(growths[srcIndex] * 0.3), 255);
        owners[dstIndex] = srcOwner;
        growths[dstIndex] = capturedGrowth;
        activeCells.add(dstIndex);
        events.push({ type: 'combat', x: dstX, y: dstY, cellIndex: dstIndex });
      } else {
        events.push({ type: 'combat', x: dstX, y: dstY, cellIndex: dstIndex });
      }
    }
  }
}

function stepSimulation() {
  const events: Array<{ type: 'burst' | 'combat' | 'spread'; x: number; y: number; cellIndex: number }> = [];
  
  // Create a copy of activeCells to iterate over
  const cellsToProcess = Array.from(activeCells);
  
  for (const cellIndex of cellsToProcess) {
    const x = cellIndex % width;
    const y = Math.floor(cellIndex / width);
    const owner = owners[cellIndex];
    
    if (owner === 0) {
      // If cell became empty, remove from active set and continue
      activeCells.delete(cellIndex);
      continue;
    }
    
    // Update growth
    const params = playerParams[owner - 1];
    const base = (params.energy + 0.4) / 1.4;
    const bonus = (1 + params.hijackEfficiency / 3.3);
    const penalty = (1 - params.hostRange / 10);
    const growthRate = base * bonus * penalty;
    
    const growthIncrease = growthRate * 255 * 0.8 * Δt;
    growths[cellIndex] = Math.min(255, growths[cellIndex] + growthIncrease);
    
    // Apply burst if conditions are met
    if (growths[cellIndex] >= 240 && burstCooldowns[cellIndex] === 0) {
      applyBurst(x, y, owner, growths[cellIndex], params, events);
    }
    
    // Apply spread
    const directions = [
      [-1, 0], [1, 0], [0, -1], [0, 1]
    ].sort(() => Math.random() - 0.5); // Randomize order
    
    for (const [dx, dy] of directions) {
      const nx = x + dx;
      const ny = y + dy;
      
      if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
      
      const neighborIndex = ny * width + nx;
      const neighborOwner = owners[neighborIndex];
      
      if (neighborOwner === 0 || neighborOwner !== owner) {
        trySpread(x, y, nx, ny, events);
      }
    }
    
    // Update burst cooldown if applicable
    if (burstCooldowns[cellIndex] > 0) {
      burstCooldowns[cellIndex] = Math.max(0, burstCooldowns[cellIndex] - 1);
    }
  }
  
  return {
    type: 'STEP_RESULT',
    buffers: {
      owners: owners.buffer,
      growths: growths.buffer,
      burstCooldowns: burstCooldowns.buffer,
      latentFlags: latentFlags.buffer
    },
    activeCells: Array.from(activeCells),
    events
  };
}

// Listen for messages from main thread
self.onmessage = function(e) {
  const { type, data } = e.data;

  switch (type) {
    case 'INIT':
      initGrid(data);
      break;
    
    case 'STEP':
      const result = stepSimulation();
      // Send back with transferables
      self.postMessage(result, [
        result.buffers.owners,
        result.buffers.growths,
        result.buffers.burstCooldowns,
        result.buffers.latentFlags
      ]);
      break;
      
    default:
      console.warn('Unknown message type:', type);
  }
};