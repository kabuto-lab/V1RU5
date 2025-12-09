// public/js/lab.ts
/// <reference lib="dom" />

// ========== СУЩЕСТВУЮЩАЯ ЛОГИКА (оставлена без изменений) ==========
let playerPoints = { 1: 10, 2: 10, 3: 10, 4: 10 };
let totalPoints = 10;

function updatePointsDisplay(playerId: number): void {
  const el = document.getElementById(`points-${playerId}`);
  if (el) el.textContent = playerPoints[playerId].toString();
}

function updateValueDisplay(sliderId: string, valueId: string): void {
  const slider = document.getElementById(sliderId) as HTMLInputElement | null;
  const valueDisplay = document.getElementById(valueId);
  if (slider && valueDisplay) {
    valueDisplay.textContent = slider.value;
  }
}

function setupSliders(): void {
  for (let player = 1; player <= 4; player++) {
    const params = ['mutation', 'aggression', 'defense', 'energy', 'stealth', 'burst', 'host', 'latency', 'hijack', 'toxin'];

    params.forEach(param => {
      const sliderId = `${param}-${player}`;
      const valueId = `${param}-value-${player}`;
      const slider = document.getElementById(sliderId) as HTMLInputElement | null;

      if (slider) {
        // Инициализация
        updateValueDisplay(sliderId, valueId);

        // Обработчик изменений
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
            // Откатываем, если превышает лимит
            this.value = oldValue.toString();
            updateValueDisplay(sliderId, valueId);
          }
        });

        // Сохраняем начальное значение
        slider.setAttribute('data-old-value', slider.value);
      }
    }
  }
}

// Randomize button
document.querySelectorAll('.dice-icon').forEach((dice, index) => {
  const playerId = index + 1;
  dice.addEventListener('click', () => {
    let remainingPoints = playerPoints[playerId];

    // Сбрасываем все слайдеры
    const params = ['mutation', 'aggression', 'defense', 'energy', 'stealth', 'burst', 'host', 'latency', 'hijack', 'toxin'];
    params.forEach(param => {
      const slider = document.getElementById(`${param}-${playerId}`) as HTMLInputElement | null;
      if (slider) {
        slider.value = '0';
        slider.setAttribute('data-old-value', '0');
        updateValueDisplay(`${param}-${playerId}`, `${param}-value-${playerId}`);
      }
    });

    // Распределяем очки случайно
    while (remainingPoints > 0) {
      const paramIndex = Math.floor(Math.random() * params.length);
      const param = params[paramIndex];
      const slider = document.getElementById(`${param}-${playerId}`) as HTMLInputElement | null;
      if (slider && parseInt(slider.value) < 10) {
        const current = parseInt(slider.value);
        slider.value = (current + 1).toString();
        slider.setAttribute('data-old-value', slider.value);
        remainingPoints--;
      }
    }

    // Обновляем отображение
    playerPoints[playerId] = 0;
    params.forEach(param => {
      const slider = document.getElementById(`${param}-${playerId}`) as HTMLInputElement | null;
      if (slider) {
        updateValueDisplay(`${param}-${playerId}`, `${param}-value-${playerId}`);
        playerPoints[playerId] += parseInt(slider.value);
      }
    });
    updatePointsDisplay(playerId);
  });
});

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  setupSliders();

  // Обновляем отображение очков
  for (let i = 1; i <= 4; i++) {
    updatePointsDisplay(i);
  }

  // Языковая поддержка (если есть)
  if (typeof (window as any).applyLanguage === 'function') {
    (window as any).applyLanguage();
  }
});

// ========== ДОБАВЛЕНО: БИТВА ВИРУСОВ ==========
// Кнопка "Начать битву"
const startBattleButton = document.createElement('button');
startBattleButton.textContent = '🚀 Начать битву';
startBattleButton.style.cssText = `
  position: fixed; top: 20px; right: 20px;
  padding: 12px 24px;
  background: #10b981;
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 16px;
  font-weight: bold;
  cursor: pointer;
  z-index: 1000;
  box-shadow: 0 4px 6px rgba(0,0,0,0.1);
`;
document.body.appendChild(startBattleButton);

// Добавляем Canvas для битвы
const battleGridContainer = document.createElement('div');
battleGridContainer.id = 'battleGridContainer';
battleGridContainer.style.cssText = `
  display: none;
  max-width: 660px;
  margin: 20px auto;
  padding: 20px;
  background: #0f172a;
  border-radius: 8px;
  text-align: center;
`;
battleGridContainer.innerHTML = `
  <h3 style="color: #cbd5e1; margin-top: 0;">Битва вирусов</h3>
  <canvas id="battleGrid" width="640" height="640"
          style="border: 1px solid #475569; background: #0a0e17; display: block; margin: 0 auto;">
    Ваш браузер не поддерживает Canvas.
  </canvas>
  <button id="backToLab" style="margin-top: 15px; padding: 10px 20px; background: #3b82f6; color: white; border: none; border-radius: 6px; cursor: pointer;">
    Вернуться к настройке
  </button>
`;
document.body.appendChild(battleGridContainer);

// === RENDER BATTLE FRAME (на основе CanvasRenderer.ts, встроенный) ===
interface CellEvent {
  type: 'burst' | 'combat' | 'spread';
  x: number;
  y: number;
}

interface GridBuffers {
  owners: Uint8Array;
  growths: Uint8Array;
  latentFlags: Uint8Array;
}

function renderBattleFrame(
  ctx: CanvasRenderingContext2D,
  gridBuffers: GridBuffers,
  events: CellEvent[],
  width: number = 128,
  height: number = 128,
  cellSize: number = 5
): void {
  const { owners, growths, latentFlags } = gridBuffers;
  const currentTime = Date.now();

  // Изоляция эффектов по canvas
  const activeEffectsMap = (renderBattleFrame as any)._activeEffectsMap ||
                          ((renderBattleFrame as any)._activeEffectsMap = new WeakMap());
  let activeEffects = activeEffectsMap.get(ctx) || [];
  activeEffectsMap.set(ctx, activeEffects);

  // Добавляем новые события
  events.forEach(event =>
    activeEffects.push({ event, startTime: currentTime })
  );

  // Троттлинг: макс. 30 эффектов
  if (activeEffects.length > 30) {
    activeEffects = activeEffects.slice(-30);
    activeEffectsMap.set(ctx, activeEffects);
  }

  // Очистка
  ctx.clearRect(0, 0, width * cellSize, height * cellSize);

  // Цвета игроков (вне цикла!)
  const playerColors = [null, '#ef4444', '#3b82f6', '#10b981', '#8b5cf6'];
  const darkR = 51, darkG = 65, darkB = 85; // #334155

  // Отрисовка сетки
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const owner = owners[idx];
      if (owner === 0) continue;

      const growth = growths[idx];
      const isLatent = Boolean(latentFlags[idx]);
      const baseColor = playerColors[owner];
      if (!baseColor) continue;

      // Оптимизированный градиент
      const r = Math.round(darkR + (parseInt(baseColor.slice(1, 3), 16) - darkR) * growth / 255);
      const g = Math.round(darkG + (parseInt(baseColor.slice(3, 5), 16) - darkG) * growth / 255);
      const b = Math.round(darkB + (parseInt(baseColor.slice(5, 7), 16) - darkB) * growth / 255);

      ctx.globalAlpha = isLatent ? 0.5 : 1.0;
      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);

      ctx.lineWidth = growth > 200 ? 2 : 1;
      ctx.strokeStyle = baseColor;
      ctx.strokeRect(x * cellSize, y * cellSize, cellSize, cellSize);
    }
  }

  // Эффекты
  ctx.globalAlpha = 1.0;
  for (let i = activeEffects.length - 1; i >= 0; i--) {
    const { event, startTime } = activeEffects[i];
    const elapsed = currentTime - startTime;
    const duration = event.type === 'burst' ? 200 : event.type === 'combat' ? 150 : 300;

    if (elapsed > duration) {
      activeEffects.splice(i, 1);
      continue;
    }

    const centerX = event.x * cellSize + cellSize / 2;
    const centerY = event.y * cellSize + cellSize / 2;
    const t = elapsed / duration;

    switch (event.type) {
      case 'burst':
        ctx.globalAlpha = 0.8 * (1 - t);
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.arc(centerX, centerY, 4, 0, 2 * Math.PI);
        ctx.fill();
        break;

      case 'combat':
        ctx.globalAlpha = 0.6 * (1 - t);
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(centerX, centerY, 3, 0, 2 * Math.PI);
        ctx.fill();
        break;

      case 'spread':
        const pulseRadius = 2 + Math.sin(t * Math.PI * 2) * 2;
        ctx.globalAlpha = Math.max(0, 0.7 * (1 - t));
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(centerX, centerY, pulseRadius, 0, 2 * Math.PI);
        ctx.fill();
        break;
    }
  }

  ctx.globalAlpha = 1.0;
}

// === WEB WORKER ИНТЕГРАЦИЯ ===
const canvas = document.getElementById('battleGrid') as HTMLCanvasElement | null;
const ctx = canvas ? canvas.getContext('2d') : null;
const backToLabBtn = document.getElementById('backToLab');

// Создаём worker (путь должен быть правильным)
const worker = new Worker('js/simulation.worker.js');

// Сбор параметров
function getPlayerParams(playerId: number): Record<string, number> {
  const params: Record<string, number> = {};
  ['mutation', 'aggression', 'defense', 'energy', 'stealth',
   'burst', 'host', 'latency', 'hijack', 'toxin'].forEach(param => {
    const el = document.getElementById(`${param}-${playerId}`) as HTMLInputElement | null;
    params[param] = parseInt(el?.value || '0');
  });
  return params;
}

// Начало битвы
startBattleButton.addEventListener('click', () => {
  const playersReady = [1,2,3,4].every(id =>
    (document.getElementById(`ready-${id}`) as HTMLInputElement)?.checked
  );

  if (!playersReady) {
    alert('Все игроки должны быть готовы (галочка "Ready")');
    return;
  }

  // Проверка: все потратили очки?
  const allZeroPoints = [1,2,3,4].every(id => playerPoints[id] === 0);
  if (!allZeroPoints) {
    if (!confirm('Не все очки распределены. Продолжить?')) return;
  }

  // Переключаем интерфейс
  const container = document.querySelector('.container');
  if (container) container.style.display = 'none';
  battleGridContainer.style.display = 'block';

  // Отправляем параметры в worker
  const playerParamSets = [1,2,3,4].map(id => getPlayerParams(id));

  worker.postMessage({
    type: 'INIT',
    playerParamSets
  });

  // Запускаем симуляцию
  function step() {
    worker.postMessage({ type: 'STEP', delta: 1/30 });
    setTimeout(step, 1000/60); // 60 FPS рендеринг
  }
  step();
});

// Возврат к лабе
backToLabBtn?.addEventListener('click', () => {
  battleGridContainer.style.display = 'none';
  const container = document.querySelector('.container');
  if (container) container.style.display = 'block';
  worker.postMessage({ type: 'STOP' });
});

// Обработка сообщений от worker'а
worker.onmessage = (e: MessageEvent) => {
  if (e.data.type === 'STEP_RESULT' && ctx) {
    const { owners, growths, latentFlags } = e.data.buffers;

    const gridBuffers: GridBuffers = {
      owners: new Uint8Array(owners),
      growths: new Uint8Array(growths),
      latentFlags: new Uint8Array(latentFlags)
    };

    renderBattleFrame(ctx, gridBuffers, e.data.events || [], 128, 128, 5);
  }
};

worker.onerror = (e: ErrorEvent) => {
  console.error('Worker error:', e);
  alert('Ошибка симуляции: ' + e.message);
};