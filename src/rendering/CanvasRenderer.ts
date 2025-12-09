// src/rendering/CanvasRenderer.ts
interface CellEvent {
  type: 'burst' | 'combat' | 'spread';
  x: number;
  y: number;
}

// Изолируем эффекты по canvas (без глобальных переменных)
const activeEffectsMap = new WeakMap<CanvasRenderingContext2D, { event: CellEvent; startTime: number }[]>();

export const renderBattleFrame = (
  ctx: CanvasRenderingContext2D,
  gridBuffers: { owners: Uint8Array; growths: Uint8Array; latentFlags: Uint8Array },
  events: CellEvent[],
  width: number,
  height: number,
  cellSize: number = 5
) => {
  const { owners, growths, latentFlags } = gridBuffers;
  const currentTime = Date.now();

  // Получаем или создаём хранилище эффектов для этого canvas
  let activeEffects = activeEffectsMap.get(ctx) ?? [];
  activeEffectsMap.set(ctx, activeEffects);

  // Добавляем новые события
  for (const event of events) {
    activeEffects.push({ event, startTime: currentTime });
  }

  // Троттлинг: макс. 30 эффектов
  const maxEffects = 30;
  if (activeEffects.length > maxEffects) {
    activeEffects = activeEffects.slice(-maxEffects);
    activeEffectsMap.set(ctx, activeEffects);
  }

  // Очистка
  ctx.clearRect(0, 0, width * cellSize, height * cellSize);

  // Рендер сетки
  const playerColors = [
    null, '#ef4444', '#3b82f6', '#10b981', '#8b5cf6'
  ];

  // Предварительно парсим цвета для производительности
  const darkR = 51, darkG = 65, darkB = 85; // #334155

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const owner = owners[idx];
      if (owner === 0) continue;

      const growth = growths[idx];
      const isLatent = Boolean(latentFlags[idx]);
      const baseColor = playerColors[owner];
      if (!baseColor) continue;

      // Градиент: тёмно-синий → цвет игрока (оптимизировано)
      const r = Math.round(darkR + (parseInt(baseColor.slice(1, 3), 16) - darkR) * growth / 255);
      const g = Math.round(darkG + (parseInt(baseColor.slice(3, 5), 16) - darkG) * growth / 255);
      const b = Math.round(darkB + (parseInt(baseColor.slice(5, 7), 16) - darkB) * growth / 255);

      ctx.globalAlpha = isLatent ? 0.5 : 1.0;
      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);

      // Обводка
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
        ctx.arc(centerX, centerY, 4, 0, Math.PI * 2);
        ctx.fill();
        break;

      case 'combat':
        ctx.globalAlpha = 0.6 * (1 - t);
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(centerX, centerY, 3, 0, Math.PI * 2);
        ctx.fill();
        break;

      case 'spread':
        // ✅ Исправлено: пульсация вместо линейного расширения
        const pulseRadius = 2 + Math.sin(t * Math.PI * 2) * 2;
        ctx.globalAlpha = Math.max(0, 0.7 * (1 - t));
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(centerX, centerY, pulseRadius, 0, Math.PI * 2);
        ctx.fill();
        break;
    }
  }

  ctx.globalAlpha = 1.0;
};