// Simulation worker with full gameplay mechanics
let grid = null;
let activeCells = new Set();
let players = [];
let ages = null; // Track age of each cell
let lastStepTime = 0;
let stepInterval = 1000 / 3.5; // ~3.5 steps per second

self.onmessage = function(e) {
  // Handle stop command
  if (e.data.type === 'STOP') {
    close();
    return;
  }

  if (e.data.type === 'INIT') {
    // 64x64 grid
    const width = 64, height = 64;
    const size = width * height;
    grid = {
      owners: new Uint8Array(size),
      growths: new Uint8Array(size),  // 0-255 representing 0-100% growth
      burstCooldowns: new Uint8Array(size),  // Cooldown counter for burst
      latentFlags: new Uint8Array(size)  // 1 if latent, 0 otherwise
    };

    // Initialize ages array to track cell age
    ages = new Uint16Array(size);

    // Start positions (16px from corners for 64x64 grid)
    const starts = [
      {x: 16, y: 16},        // P1
      {x: 47, y: 16},        // P2 (64-17)
      {x: 16, y: 47},        // P3
      {x: 47, y: 47}        // P4
    ];

    starts.forEach((pos, i) => {
      const idx = pos.y * width + pos.x;
      grid.owners[idx] = i + 1;
      grid.growths[idx] = 100;  // Start with medium growth
      grid.burstCooldowns[idx] = 0;  // No initial cooldown
      grid.latentFlags[idx] = 0;  // Not latent initially
      ages[idx] = 0; // New cell has age 0
      activeCells.add(idx);
    });

    players = e.data.playerParamSets;
    lastStepTime = Date.now();
  }

  if (e.data.type === 'STEP') {
    const currentTime = Date.now();
    const deltaTime = (currentTime - lastStepTime) / 1000; // in seconds
    lastStepTime = currentTime;

    const width = 64, height = 64;
    const size = width * height;
    const events = [];

    // Update ages for all cells
    for (let i = 0; i < size; i++) {
      if (grid.owners[i] !== 0) {
        ages[i] = (ages[i] + 1000 / 3.5) % 65536; // Increase age by ~286ms per step at 3.5 steps/sec
      } else {
        ages[i] = 0; // Reset age for empty cells
      }

      // Update burst cooldowns
      if (grid.burstCooldowns[i] > 0) {
        grid.burstCooldowns[i] = Math.max(0, grid.burstCooldowns[i] - 1);
      }
    }

    // Process each active cell
    const activeCellsArray = Array.from(activeCells);
    for (const idx of activeCellsArray) {
      const x = idx % width;
      const y = Math.floor(idx / width);
      const owner = grid.owners[idx];

      if (owner === 0) continue;

      const playerParams = players[owner - 1];

      // Growth phase: Energy + Hijack Efficiency with penalty from Host Range
      const baseGrowthRate = 1.0; // Base growth rate
      const energyFactor = playerParams.energy / 10.0; // 0-1 scale
      const hijackFactor = playerParams.hijack / 10.0; // 0-1 scale
      const hostPenalty = playerParams.host / 20.0; // Penalty: 0-0.5

      const actualGrowthRate = baseGrowthRate * (0.5 + 0.5 * energyFactor) * (0.5 + 0.5 * hijackFactor) * (1.0 - hostPenalty);

      // Apply growth but cap at 255
      grid.growths[idx] = Math.min(255, grid.growths[idx] + Math.floor(actualGrowthRate * 10));

      // Combat phase: Check for cells with different owners
      const dirs = [[-1,0],[1,0],[0,-1],[0,1]];
      for (const [dx, dy] of dirs) {
        const nx = x + dx;
        const ny = y + dy;

        if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
          const nidx = ny * width + nx;
          const neighborOwner = grid.owners[nidx];

          if (neighborOwner !== 0 && neighborOwner !== owner) {
            // Battle between two viruses
            const neighborParams = players[neighborOwner - 1];

            // Calculate battle strength based on parameters
            const attackerStrength = calculateCombatStrength(playerParams);
            const defenderStrength = calculateCombatStrength(neighborParams);

            // Determine winner based on strength comparison
            if (Math.random() * (attackerStrength + defenderStrength) < attackerStrength) {
              // Attacker wins
              const oldOwner = grid.owners[nidx];
              grid.owners[nidx] = owner;
              grid.growths[nidx] = Math.floor(grid.growths[idx] / 2); // New cell starts with half growth
              grid.burstCooldowns[nidx] = 0;
              grid.latentFlags[nidx] = 0;
              ages[nidx] = 0; // Reset age

              activeCells.add(nidx);
              events.push({ type: 'combat', x: nx, y: ny, winner: owner, loser: oldOwner });
            } else {
              // Defender wins or holds ground
              grid.growths[idx] = Math.max(0, grid.growths[idx] - 5); // Attacker takes damage
              if (grid.growths[idx] <= 0) {
                // Cell dies
                grid.owners[idx] = 0;
                grid.growths[idx] = 0;
                grid.burstCooldowns[idx] = 0;
                grid.latentFlags[idx] = 0;
                ages[idx] = 0;
                activeCells.delete(idx);
                events.push({ type: 'death', x: x, y: y, owner: owner });
              }
            }
          }
        }
      }

      // Check for burst cooldown expiration and burst size
      if (grid.burstCooldowns[idx] === 0 && playerParams.burst > 0 && Math.random() < playerParams.burst / 50) {
        // Execute burst: create offspring in random directions
        executeBurst(idx, x, y, width, height, owner, playerParams, events);
      }

      // Latency system: if cell is latent, it doesn't grow or spread but resists attacks
      if (grid.latentFlags[idx] === 1) {
        continue; // Latent cells don't participate in normal growth/spread this turn
      }

      // Spread phase: Aggression/Stealth mechanics
      for (const [dx, dy] of dirs) {
        const nx = x + dx;
        const ny = y + dy;

        if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
          const nidx = ny * width + nx;

          if (grid.owners[nidx] === 0) {
            // Attempt to spread to empty cell
            const aggression = playerParams.aggression / 10.0; // 0-1 scale
            const stealth = playerParams.stealth / 10.0; // 0-1 scale

            // Calculate spread chance based on aggression and environment
            const baseChance = 0.3 + aggression * 0.4 + stealth * 0.3;

            if (Math.random() < baseChance) {
              grid.owners[nidx] = owner;
              grid.growths[nidx] = 25; // Start with low growth
              grid.burstCooldowns[nidx] = 0;
              grid.latentFlags[nidx] = 0; // New cells are not latent
              ages[nidx] = 0; // Reset age

              activeCells.add(nidx);
              events.push({ type: 'spread', x: nx, y: ny, fromX: x, fromY: y });
            }
          }
        }
      }

      // Toxin damage: affects rival cells in adjacent area
      if (playerParams.toxin > 0) {
        applyToxinDamage(idx, x, y, width, height, owner, playerParams, events);
      }
    }

    // Count cells for each player to check win condition
    const playerCounts = [0, 0, 0, 0, 0]; // Index 0 unused, players 1-4
    for (let i = 0; i < size; i++) {
      if (grid.owners[i] > 0) {
        playerCounts[grid.owners[i]]++;
      }
    }

    // Check win conditions (any player has 90% of the board)
    const totalCells = width * height;
    let winningPlayer = 0;
    for (let player = 1; player <= 4; player++) {
      if (playerCounts[player] > 0 && playerCounts[player] >= totalCells * 0.9) {
        winningPlayer = player;
        break;
      }
    }

    // Create copies of the arrays to avoid transfer issues
    self.postMessage({
      type: 'STEP_RESULT',
      buffers: {
        owners: new Uint8Array(grid.owners),
        growths: new Uint8Array(grid.growths),
        burstCooldowns: new Uint8Array(grid.burstCooldowns),
        latentFlags: new Uint8Array(grid.latentFlags),
        ages: new Uint16Array(ages) // Include ages buffer
      },
      activeCells: Array.from(activeCells),
      events,
      winningPlayer: winningPlayer // Add winning player info
    });
  }
};

// Helper function to calculate combat strength
function calculateCombatStrength(params) {
  // Combine parameters to determine battle effectiveness
  return params.aggression * 0.3 +
         params.defense * 0.2 +
         params.energy * 0.1 +
         params.toxin * 0.25 +
         params.hijack * 0.15;
}

// Helper function to execute burst
function executeBurst(idx, x, y, width, height, owner, params, events) {
  const burstSize = params.burst;
  const dirs = [[-1,-1], [-1,0], [-1,1], [0,-1], [0,1], [1,-1], [1,0], [1,1]];
  const playerParams = players[owner - 1];

  // Number of directions to burst in
  const directions = Math.min(burstSize, dirs.length);

  for (let i = 0; i < directions; i++) {
    const [dx, dy] = dirs[i];
    const nx = x + dx;
    const ny = y + dy;

    if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
      const nidx = ny * width + nx;
      const neighborOwner = grid.owners[nidx];

      if (neighborOwner === 0 || neighborOwner !== owner) {
        // Try to colonize this cell
        const successChance = Math.min(0.8, 0.2 + (playerParams.aggression / 50));

        if (Math.random() < successChance) {
          const oldOwner = grid.owners[nidx];
          grid.owners[nidx] = owner;
          grid.growths[nidx] = Math.min(255, Math.floor(grid.growths[idx] * 0.7)); // Start with 70% of parent's growth
          grid.burstCooldowns[nidx] = 0;
          grid.latentFlags[nidx] = 0;
          ages[nidx] = 0;

          if (!activeCells.has(nidx)) {
            activeCells.add(nidx);
          }

          events.push({ type: 'burst', x: nx, y: ny, fromX: x, fromY: y });
        }
      }
    }
  }

  // Risk of cell death after burst
  const deathRisk = burstSize / 30; // Higher burst size = higher death risk
  if (Math.random() < deathRisk) {
    // Cell dies after burst
    grid.owners[idx] = 0;
    grid.growths[idx] = 0;
    grid.burstCooldowns[idx] = 0;
    grid.latentFlags[idx] = 0;
    ages[idx] = 0;
    activeCells.delete(idx);
    events.push({ type: 'burst_death', x: x, y: y, owner: owner });
  } else {
    // Set cooldown after burst
    grid.burstCooldowns[idx] = Math.max(10, 30 - playerParams.burst * 2); // Higher burst = shorter cooldown
  }
}

// Helper function to apply toxin damage
function applyToxinDamage(idx, x, y, width, height, owner, params, events) {
  if (params.toxin === 0) return;

  const dirs = [[-1,-1], [-1,0], [-1,1], [0,-1], [0,1], [1,-1], [1,0], [1,1]];

  for (const [dx, dy] of dirs) {
    const nx = x + dx;
    const ny = y + dy;

    if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
      const nidx = ny * width + nx;
      const neighborOwner = grid.owners[nidx];

      if (neighborOwner !== 0 && neighborOwner !== owner) {
        // Damage rival cell
        const damage = Math.floor(params.toxin * 1.5); // Toxin value * damage factor
        grid.growths[nidx] = Math.max(0, grid.growths[nidx] - damage);

        if (grid.growths[nidx] <= 0) {
          // Cell dies from toxin
          grid.owners[nidx] = 0;
          grid.burstCooldowns[nidx] = 0;
          grid.latentFlags[nidx] = 0;
          ages[nidx] = 0;
          activeCells.delete(nidx);
          events.push({ type: 'toxin_death', x: nx, y: ny, attacker: owner });
        } else {
          events.push({ type: 'toxin_damage', x: nx, y: ny, damage: damage });
        }
      }
    }
  }
}

    // Create copies of the arrays to avoid transfer issues
    self.postMessage({
      type: 'STEP_RESULT',
      buffers: {
        owners: new Uint8Array(grid.owners),
        growths: new Uint8Array(grid.growths),
        burstCooldowns: new Uint8Array(grid.burstCooldowns),
        latentFlags: new Uint8Array(grid.latentFlags),
        ages: new Uint16Array(ages) // Include ages buffer
      },
      activeCells: Array.from(activeCells),
      events,
      winningPlayer: winningPlayer // Add winning player info
    });
  }

  // Handle stop command
  if (e.data.type === 'STOP') {
    close();
  }
};