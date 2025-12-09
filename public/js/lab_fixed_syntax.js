// === MINIMAL LAB.JS TO TEST SYNTAX ===
let playerPoints = { 1: 10, 2: 10, 3: 10, 4: 10 };
let totalPoints = 10;

function updatePointsDisplay(playerId) {
  const el = document.getElementById(`points-${playerId}`);
  if (el) el.textContent = playerPoints[playerId];
}

function updateValueDisplay(sliderId, valueId) {
  const slider = document.getElementById(sliderId);
  const valueDisplay = document.getElementById(valueId);
  if (slider && valueDisplay) {
    valueDisplay.textContent = slider.value;
  }
}

function setupSliders() {
  for (let player = 1; player <= 4; player++) {
    const params = ['mutation', 'aggression', 'defense', 'energy', 'stealth', 'burst', 'host', 'latency', 'hijack', 'toxin'];
    params.forEach(param => {
      const sliderId = `${param}-${player}`;
      const valueId = `${param}-value-${player}`;
      const slider = document.getElementById(sliderId);
      if (slider) {
        updateValueDisplay(sliderId, valueId);
        slider.addEventListener('input', function() {
          const currentValue = parseInt(this.value);
          const oldValue = parseInt(this.getAttribute('data-old-value') || '0');
          const diff = oldValue - currentValue;
          if (playerPoints[player] + diff >= 0 && playerPoints[player] + diff <= totalPoints) {
            playerPoints[player] += diff;
            this.setAttribute('data-old-value', currentValue.toString());
            updatePointsDisplay(player);
            updateValueDisplay(sliderId, valueId);
          } else {
            this.value = oldValue.toString();
            updateValueDisplay(sliderId, valueId);
          }
        });
        slider.setAttribute('data-old-value', slider.value);
      }
    });
  }
}

document.querySelectorAll('.dice-icon').forEach((dice, index) => {
  const playerId = index + 1;
  dice.addEventListener('click', () => {
    let remainingPoints = playerPoints[playerId];
    const params = ['mutation', 'aggression', 'defense', 'energy', 'stealth', 'burst', 'host', 'latency', 'hijack', 'toxin'];
    params.forEach(param => {
      const slider = document.getElementById(`${param}-${playerId}`);
      if (slider) {
        slider.value = '0';
        slider.setAttribute('data-old-value', '0');
        updateValueDisplay(`${param}-${playerId}`, `${param}-value-${playerId}`);
      }
    });
    while (remainingPoints > 0) {
      const paramIndex = Math.floor(Math.random() * params.length);
      const param = params[paramIndex];
      const slider = document.getElementById(`${param}-${playerId}`);
      if (slider && parseInt(slider.value) < 10) {
        const current = parseInt(slider.value);
        slider.value = (current + 1).toString();
        slider.setAttribute('data-old-value', slider.value);
        remainingPoints--;
      }
    }
    playerPoints[playerId] = 0;
    params.forEach(param => {
      const slider = document.getElementById(`${param}-${playerId}`);
      if (slider) {
        updateValueDisplay(`${param}-${playerId}`, `${param}-value-${playerId}`);
        playerPoints[playerId] += parseInt(slider.value);
      }
    });
    updatePointsDisplay(playerId);
  });
});

document.addEventListener('DOMContentLoaded', () => {
  setupSliders();
  for (let i = 1; i <= 4; i++) updatePointsDisplay(i);
  if (typeof applyLanguage === 'function') applyLanguage();
  
  // Add event listeners for burger menu
  const burgerMenu = document.getElementById('burgerMenu');
  const sideMenu = document.getElementById('sideMenu');
  
  if (burgerMenu && sideMenu) {
    burgerMenu.addEventListener('click', () => {
      sideMenu.classList.toggle('active');
    });
  }
});

// Create battle UI
const startBattleSidebarBtn = document.getElementById('startBattleSidebarBtn');
startBattleSidebarBtn?.addEventListener('click', () => {
  // Skip validation for now to test syntax
  battleGridContainer.style.display = 'block';
  const playerParamSets = [1,2,3,4].map(id => getPlayerParams(id));
  worker.postMessage({ type: 'INIT', playerParamSets });

  function step() {
    worker.postMessage({ type: 'STEP' });
    setTimeout(step, 1000 / 3.5); // 3.5 steps per second
  }
  step();
});

const testBattleBtn = document.getElementById('testBattleBtn');
testBattleBtn?.addEventListener('click', () => {
  for (let playerId = 1; playerId <= 4; playerId++) {
    const params = ['mutation', 'aggression', 'defense', 'energy', 'stealth', 'burst', 'host', 'latency', 'hijack', 'toxin'];
    params.forEach(param => {
      const slider = document.getElementById(`${param}-${playerId}`);
      if (slider) {
        const randomValue = Math.floor(Math.random() * 11);
        slider.value = randomValue.toString();
        slider.setAttribute('data-old-value', randomValue.toString());
        updateValueDisplay(`${param}-${playerId}`, `${param}-value-${playerId}`);
      }
    });
    
    let totalParamValue = 0;
    params.forEach(param => {
      const slider = document.getElementById(`${param}-${playerId}`);
      if (slider) {
        totalParamValue += parseInt(slider.value);
      }
    });
    playerPoints[playerId] = totalParamValue;
    updatePointsDisplay(playerId);
  }

  for (let playerId = 1; playerId <= 4; playerId++) {
    const readyCheckbox = document.getElementById(`ready-${playerId}`);
    if (readyCheckbox) {
      readyCheckbox.checked = true;
    }
  }

  battleGridContainer.style.display = 'block';
  const playerParamSets = [1,2,3,4].map(id => getPlayerParams(id));
  worker.postMessage({ type: 'INIT', playerParamSets });

  function step() {
    worker.postMessage({ type: 'STEP' });
    setTimeout(step, 1000 / 3.5); // 3.5 steps per second
  }
  step();
});

const battleGridContainer = document.createElement('div');
battleGridContainer.id = 'battleGridContainer';
battleGridContainer.style.cssText = 'display:none;margin:0;padding:0;background:#0f172a;position:fixed;top:0;left:0;width:100%;height:100%;z-index:1000;';
battleGridContainer.innerHTML = `
  <h3 style="color:#cbd5e1;position:absolute;top:10px;left:10px;z-index:1001;">Битва вирусов</h3>
  <canvas id="battleGrid" width="2560" height="2560" style="border:1px solid #475569;background:#0a0e17;display:block;position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);"></canvas>
  <button id="backToLab" style="position:absolute;bottom:20px;right:20px;padding:10px 20px;background:#3b82f6;color:white;border:none;border-radius:6px;cursor:pointer;z-index:1001;">Вернуться к настройке</button>
`;
document.body.appendChild(battleGridContainer);

function getPlayerParams(playerId) {
  const params = {};
  ['mutation', 'aggression', 'defense', 'energy', 'stealth', 'burst', 'host', 'latency', 'hijack', 'toxin'].forEach(param => {
    const el = document.getElementById(`${param}-${playerId}`);
    params[param] = parseInt((el && el.value) || '0');
  });
  return params;
}

// Helper function to draw rounded rectangles
function roundedRect(ctx, x, y, width, height, radius) {
  if (width < 2 * radius) radius = width / 2;
  if (height < 2 * radius) radius = height / 2;

  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

// FPS tracking variables
let frameCount = 0;
let lastFpsUpdate = performance.now();
let currentFps = 0;

// Add FPS counter element to the battle container
const fpsCounter = document.createElement('div');
fpsCounter.id = 'fpsCounter';
fpsCounter.style.cssText = 'position:absolute;top:10px;right:10px;padding:5px 10px;background:rgba(0,0,0,0.7);color:white;font:14px Arial;z-index:1001;';
battleGridContainer.appendChild(fpsCounter);

function renderBattleFrame(ctx, gridBuffers, events, width = 64, height = 64, cellSize = 40) {
  // Calculate FPS
  frameCount++;
  const now = performance.now();
  const elapsed = now - lastFpsUpdate;
  
  if (elapsed >= 1000) {
    currentFps = Math.round((frameCount * 1000) / elapsed);
    frameCount = 0;
    lastFpsUpdate = now;
    if (fpsCounter) {
      fpsCounter.textContent = `FPS: ${currentFps}`;
    }
  }

  const { owners, growths, burstCooldowns, latentFlags, ages } = gridBuffers;
  const currentTime = Date.now();
  const activeEffectsMap = renderBattleFrame._activeEffectsMap || (renderBattleFrame._activeEffectsMap = new WeakMap());
  let activeEffects = activeEffectsMap.get(ctx) || [];
  activeEffectsMap.set(ctx, activeEffects);

  events.forEach(event => activeEffects.push({ event, startTime: currentTime }));
  if (activeEffects.length > 30) {
    activeEffects = activeEffects.slice(-30);
    activeEffectsMap.set(ctx, activeEffects);
  }

  ctx.clearRect(0, 0, width * cellSize, height * cellSize);
  const newColors = [null, '#F89191', '#93F6D4', '#8EB7FA', '#B08FF9']; // Max new colors
  const oldColors = [null, '#700000', '#086847', '#032B6C', '#24056A']; // Max old colors

  // Draw territory aura
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const owner = owners[idx];
      if (owner === 0) continue;
      
      // Find neighbors to determine if this cell is on the border
      let hasEmptyNeighbor = false;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
            if (owners[ny * width + nx] === 0) {
              hasEmptyNeighbor = true;
              break;
            }
          }
        }
        if (hasEmptyNeighbor) break;
      }
      
      if (hasEmptyNeighbor) {
        const age = ages[idx];
        const tAge = Math.min(1, age / 60000); // Interpolate based on age (0 to 1)

        // Interpolate between new and old colors based on age
        const newR = parseInt(newColors[owner].slice(1, 3), 16);
        const newG = parseInt(newColors[owner].slice(3, 5), 16);
        const newB = parseInt(newColors[owner].slice(5, 7), 16);
        const oldR = parseInt(oldColors[owner].slice(1, 3), 16);
        const oldG = parseInt(oldColors[owner].slice(3, 5), 16);
        const oldB = parseInt(oldColors[owner].slice(5, 7), 16);

        const r = Math.round(newR * (1 - tAge) + oldR * tAge);
        const g = Math.round(newG * (1 - tAge) + oldG * tAge);
        const b = Math.round(newB * (1 - tAge) + oldB * tAge);

        const auraColor = `rgb(${r}, ${g}, ${b})`;

        ctx.globalAlpha = 0.15;
        ctx.shadowColor = auraColor;
        ctx.shadowBlur = 10;
        ctx.fillStyle = auraColor;
        // Draw rounded rectangle based on morphing rules
        const tMorph = Math.min(1, age / 2000);
        const cornerRadius = (1 - tMorph) * cellSize / 2;
        
        roundedRect(ctx, x * cellSize, y * cellSize, cellSize, cellSize, cornerRadius);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    }
  }

  // Draw cells
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const owner = owners[idx];
      if (owner === 0) continue;
      const growth = growths[idx];
      const isLatent = Boolean(latentFlags[idx]);
      const age = ages[idx];
      if (!newColors[owner]) continue;
      
      // Interpolate between new and old colors based on age
      const newR = parseInt(newColors[owner].slice(1, 3), 16);
      const newG = parseInt(newColors[owner].slice(3, 5), 16);
      const newB = parseInt(newColors[owner].slice(5, 7), 16);
      const oldR = parseInt(oldColors[owner].slice(1, 3), 16);
      const oldG = parseInt(oldColors[owner].slice(3, 5), 16);
      const oldB = parseInt(oldColors[owner].slice(5, 7), 16);
      
      const tAge = Math.min(1, age / 60000); // Interpolate based on age (0 to 1)
      // Calculate base color after aging interpolation
      const baseR = Math.round(newR * (1 - tAge) + oldR * tAge);
      const baseG = Math.round(newG * (1 - tAge) + oldG * tAge);
      const baseB = Math.round(newB * (1 - tAge) + oldB * tAge);

      // Apply growth effect to the base color, but ensure visibility
      const brightnessFactor = growth / 255;
      const finalR = Math.max(30, Math.round(baseR * (0.3 + 0.7 * brightnessFactor))); // Ensure min brightness
      const finalG = Math.max(30, Math.round(baseG * (0.3 + 0.7 * brightnessFactor)));
      const finalB = Math.max(30, Math.round(baseB * (0.3 + 0.7 * brightnessFactor)));
      
      ctx.globalAlpha = isLatent ? 0.5 : 1.0;
      
      // Draw with morphing shape based on age
      const tMorph = Math.min(1, age / 2000);
      const cornerRadius = (1 - tMorph) * cellSize / 2;
      
      // Use solid fill instead of gradient
      ctx.fillStyle = `rgb(${finalR}, ${finalG}, ${finalB})`;
      
      roundedRect(ctx, x * cellSize, y * cellSize, cellSize, cellSize, cornerRadius);
      ctx.fill();
      
      // Add glow for latency effect
      if (isLatent) {
        ctx.shadowColor = '#6366f1'; // Indigo glow for latency
        ctx.shadowBlur = 15;
        ctx.strokeStyle = '#6366f1';
        ctx.lineWidth = 2;
        roundedRect(ctx, x * cellSize, y * cellSize, cellSize, cellSize, cornerRadius);
        ctx.stroke();
        ctx.shadowBlur = 0;
      } else {
        // Draw growth ring with rounded corners
        const strokeR = Math.min(255, Math.round(finalR * 1.2));
        const strokeG = Math.min(255, Math.round(finalG * 1.2));
        const strokeB = Math.min(255, Math.round(finalB * 1.2));
        ctx.strokeStyle = `rgb(${strokeR}, ${strokeG}, ${strokeB})`;
        ctx.lineWidth = growth > 200 ? 2 : 1;
        roundedRect(ctx, x * cellSize, y * cellSize, cellSize, cellSize, cornerRadius);
        ctx.stroke();
      }
    }
  }
  ctx.globalAlpha = 1.0;

  // Draw spread trails
  for (let i = activeEffects.length - 1; i >= 0; i--) {
    const { event, startTime } = activeEffects[i];
    const elapsed = currentTime - startTime;
    const duration = 300; // Spread trail duration

    if (elapsed > duration) {
      activeEffects.splice(i, 1);
      continue;
    }

    const t = elapsed / duration;
    if (event.type === 'spread' && event.fromX !== undefined && event.fromY !== undefined) {
      const startX = event.fromX * cellSize + cellSize / 2;
      const startY = event.fromY * cellSize + cellSize / 2;
      const endX = event.x * cellSize + cellSize / 2;
      const endY = event.y * cellSize + cellSize / 2;

      ctx.globalAlpha = 0.7 * (1 - t);
      ctx.strokeStyle = '#22c55e'; // Green for spread
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(endX, endY);
      ctx.stroke();
    }
  }

  // Draw visual effects (burst, combat, spread, death, toxin, etc.)
  for (let i = activeEffects.length - 1; i >= 0; i--) {
    const { event, startTime } = activeEffects[i];
    let duration;

    switch (event.type) {
      case 'burst':
        duration = 300;
        break;
      case 'combat':
        duration = 200;
        break;
      case 'spread':
        duration = 300;
        break;
      case 'death':
        duration = 500;
        break;
      case 'toxin_damage':
        duration = 200;
        break;
      case 'toxin_death':
        duration = 400;
        break;
      case 'burst_death':
        duration = 350;
        break;
      default:
        duration = 300;
    }

    const elapsed = currentTime - startTime;
    if (elapsed > duration) {
      activeEffects.splice(i, 1);
      continue;
    }
    const centerX = event.x * cellSize + cellSize / 2;
    const centerY = event.y * cellSize + cellSize / 2;
    const t = elapsed / duration;

    switch (event.type) {
      case 'burst':
        // Central explosion
        ctx.globalAlpha = 0.8 * (1 - t);
        const explosionGradient = ctx.createRadialGradient(
          centerX, centerY, 0,
          centerX, centerY, 10
        );
        explosionGradient.addColorStop(0, 'rgba(249, 115, 22, 0.8)');
        explosionGradient.addColorStop(1, 'rgba(249, 115, 22, 0)');
        ctx.fillStyle = explosionGradient;
        ctx.beginPath();
        ctx.arc(centerX, centerY, 10, 0, 2 * Math.PI);
        ctx.fill();

        // Flying particles in multiple directions
        const directions = event.fromX !== undefined ? 8 : 7; 
        for (let j = 0; j < directions; j++) {
          const angle = (2 * Math.PI * j / directions) + (Math.PI / 4) * t;
          const dist = 20 * t;
          const particleX = centerX + Math.cos(angle) * dist;
          const particleY = centerY + Math.sin(angle) * dist;

          ctx.globalAlpha = 0.7 * (1 - t);
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.arc(particleX, particleY, 3, 0, 2 * Math.PI);
          ctx.fill();
        }
        break;

      case 'combat':
        ctx.globalAlpha = 0.6 * (1 - t);
        const combatGradient = ctx.createRadialGradient(
          centerX, centerY, 0,
          centerX, centerY, 8
        );
        combatGradient.addColorStop(0, 'rgba(239, 68, 68, 0.8)');
        combatGradient.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = combatGradient;
        ctx.beginPath();
        ctx.arc(centerX, centerY, 8, 0, 2 * Math.PI);
        ctx.fill();
        break;

      case 'spread':
        const pulseRadius = 5 + Math.sin(t * Math.PI * 4) * 2;
        ctx.globalAlpha = Math.max(0, 0.7 * (1 - t));
        const spreadGradient = ctx.createRadialGradient(
          centerX, centerY, 0,
          centerX, centerY, pulseRadius
        );
        spreadGradient.addColorStop(0, 'rgba(34, 197, 94, 0.8)');
        spreadGradient.addColorStop(1, 'rgba(34, 197, 94, 0)');
        ctx.fillStyle = spreadGradient;
        ctx.beginPath();
        ctx.arc(centerX, centerY, pulseRadius, 0, 2 * Math.PI);
        ctx.fill();
        break;

      case 'death':
        // Death effect - rapid fade and shrink
        const shrinkSize = (1 - t) * cellSize;
        ctx.globalAlpha = (1 - t);
        ctx.fillStyle = '#000000';
        ctx.fillRect(
          centerX - shrinkSize / 2, 
          centerY - shrinkSize / 2, 
          shrinkSize, 
          shrinkSize
        );
        break;

      case 'toxin_damage':
        // Toxin effect - green pulse
        ctx.globalAlpha = 0.5 * Math.sin(t * Math.PI * 6) * (1 - t);
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(centerX, centerY, 6, 0, 2 * Math.PI);
        ctx.fill();
        break;

      case 'toxin_death':
        // Toxin death - toxic decay effect
        ctx.globalAlpha = 0.8 * (1 - t);
        const decayGradient = ctx.createRadialGradient(
          centerX, centerY, 0,
          centerX, centerY, 10
        );
        decayGradient.addColorStop(0, 'rgba(34, 197, 94, 0.8)');
        decayGradient.addColorStop(1, 'rgba(34, 197, 94, 0)');
        ctx.fillStyle = decayGradient;
        ctx.beginPath();
        ctx.arc(centerX, centerY, 10, 0, 2 * Math.PI);
        ctx.fill();
        break;

      case 'burst_death':
        // Burst death - explosive decay
        ctx.globalAlpha = 0.9 * (1 - t);
        const burstDeathGradient = ctx.createRadialGradient(
          centerX, centerY, 0,
          centerX, centerY, 12
        );
        burstDeathGradient.addColorStop(0, 'rgba(249, 115, 22, 0.9)');
        burstDeathGradient.addColorStop(1, 'rgba(249, 115, 22, 0)');
        ctx.fillStyle = burstDeathGradient;
        ctx.beginPath();
        ctx.arc(centerX, centerY, 12, 0, 2 * Math.PI);
        ctx.fill();

        // Explosion fragments
        for (let j = 0; j < 12; j++) {
          const angle = (2 * Math.PI * j / 12) + (Math.PI / 6) * t;
          const dist = 25 * t;
          const fragX = centerX + Math.cos(angle) * dist;
          const fragY = centerY + Math.sin(angle) * dist;

          ctx.globalAlpha = 0.6 * (1 - t);
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.arc(fragX, fragY, 2, 0, 2 * Math.PI);
          ctx.fill();
        }
        break;
    }
  }
  ctx.globalAlpha = 1.0;
}

// Function to handle win condition
function handleWin(winningPlayer) {
  const playerNames = ['', 'Red', 'Blue', 'Green', 'Purple'];
  const playerColors = ['', '#ef4444', '#3b82f6', '#10b981', '#8b5cf6'];

  const winMessage = document.createElement('div');
  winMessage.id = 'win-message';
  winMessage.style.cssText = `
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    padding: 20px 40px;
    background: ${playerColors[winningPlayer]};
    color: white;
    font-size: 36px;
    font-weight: bold;
    border-radius: 10px;
    box-shadow: 0 8px 25px rgba(0, 0, 0, 0.5);
    z-index: 2000;
    text-align: center;
    animation: pulse 1.5s infinite;
  `;

  winMessage.innerHTML = `${playerNames[winningPlayer]} Wins!<br>90% of Board Controlled`;

  // Add animation style to the document if not already present
  const styleId = 'win-animation-style';
  if (!document.getElementById(styleId)) {
    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `
      @keyframes pulse {
        0% { transform: translate(-50%, -50%) scale(1); }
        50% { transform: translate(-50%, -50%) scale(1.05); }
        100% { transform: translate(-50%, -50%) scale(1); }
      }
    `;
    document.head.appendChild(style);
  }

  battleGridContainer.appendChild(winMessage);

  // Stop the simulation after win
  setTimeout(() => {
    worker.postMessage({ type: 'STOP' });
  }, 3000);

  // Return to lab after delay
  setTimeout(() => {
    battleGridContainer.style.display = 'none';
    const containerElement2 = document.querySelector('.container');
    if (containerElement2) containerElement2.style.display = 'block';

    // Remove win message
    if (winMessage.parentNode) {
      winMessage.parentNode.removeChild(winMessage);
    }
  }, 5000);
}

// Worker and Events
const canvas = document.getElementById('battleGrid');
const ctx = canvas ? canvas.getContext('2d') : null;
const backToLabBtn = document.getElementById('backToLab');
const worker = new Worker('js/simulation.worker.js');

backToLabBtn?.addEventListener('click', () => {
  battleGridContainer.style.display = 'none';
  const containerElement2 = document.querySelector('.container');
  if (containerElement2) containerElement2.style.display = 'block';
  worker.postMessage({ type: 'STOP' });
});

worker.onmessage = (e) => {
  if (e.data.type === 'STEP_RESULT' && ctx) {
    const { owners, growths, burstCooldowns, latentFlags, ages } = e.data.buffers;
    const gridBuffers = {
      owners: new Uint8Array(owners),
      growths: new Uint8Array(growths),
      burstCooldowns: new Uint8Array(burstCooldowns),  // Include burst cooldowns
      latentFlags: new Uint8Array(latentFlags),
      ages: new Uint16Array(ages) // Include ages buffer
    };

    renderBattleFrame(ctx, gridBuffers, e.data.events || [], 64, 64, 40);

    // Check win condition
    if (e.data.winningPlayer && e.data.winningPlayer > 0) {
      handleWin(e.data.winningPlayer);
    }
  }
};

worker.onerror = (e) => {
  console.error('Worker error:', e);
  alert('Ошибка симуляции: ' + e.message);
};