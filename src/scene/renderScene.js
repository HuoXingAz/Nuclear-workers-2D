import { t as translate } from '../i18n';

/**
 * 《核能打工人》Phase 3 动态 2D Canvas 场景渲染引擎
 * 零外部图片依赖，纯代码绘制：昼夜天空、动态升级核电站、实时液位储罐、变色大海与变异生物、5阶段变异主角、公关鞠躬团队与记者闪光灯
 */

function lerp(a, b, t) {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

function lerpColor(c1, c2, t) {
  const k = Math.max(0, Math.min(1, t));
  const r = Math.round(lerp(c1[0], c2[0], k));
  const g = Math.round(lerp(c1[1], c2[1], k));
  const b = Math.round(lerp(c1[2], c2[2], k));
  return `rgb(${r}, ${g}, ${b})`;
}

function getSkyPalette(hour, minute, pollution) {
  const h = hour + minute / 60;
  const pol = Math.min(1, pollution / 100);

  // 计算夜晚权重 0=正午白天, 1=深夜
  let nightFactor = 0;
  let duskFactor = 0;
  if (h >= 19.5 || h < 5.0) {
    nightFactor = 1;
  } else if (h >= 17.5 && h < 19.5) {
    nightFactor = (h - 17.5) / 2;
    duskFactor = Math.sin(nightFactor * Math.PI);
  } else if (h >= 5.0 && h < 7.0) {
    nightFactor = 1 - (h - 5.0) / 2;
    duskFactor = Math.sin(nightFactor * Math.PI);
  }

  const dayTop = [32, 106, 185];
  const dayBot = [125, 198, 238];
  const nightTop = [8, 12, 30];
  const nightBot = [22, 32, 64];
  const duskBot = [232, 118, 72];
  const toxicTint = [78, 128, 62];

  let top = [
    lerp(dayTop[0], nightTop[0], nightFactor),
    lerp(dayTop[1], nightTop[1], nightFactor),
    lerp(dayTop[2], nightTop[2], nightFactor),
  ];
  let bot = [
    lerp(dayBot[0], nightBot[0], nightFactor),
    lerp(dayBot[1], nightBot[1], nightFactor),
    lerp(dayBot[2], nightBot[2], nightFactor),
  ];

  if (duskFactor > 0.01) {
    bot = [
      lerp(bot[0], duskBot[0], duskFactor * 0.75),
      lerp(bot[1], duskBot[1], duskFactor * 0.75),
      lerp(bot[2], duskBot[2], duskFactor * 0.75),
    ];
  }

  // 高海水污染时天际线泛起淡淡毒雾绿
  if (pol > 0.25) {
    const haze = (pol - 0.25) * 0.5;
    bot = [
      lerp(bot[0], toxicTint[0], haze),
      lerp(bot[1], toxicTint[1], haze),
      lerp(bot[2], toxicTint[2], haze),
    ];
  }

  return {
    topColor: `rgb(${Math.round(top[0])}, ${Math.round(top[1])}, ${Math.round(top[2])})`,
    botColor: `rgb(${Math.round(bot[0])}, ${Math.round(bot[1])}, ${Math.round(bot[2])})`,
    nightFactor,
    duskFactor,
  };
}

function drawSkyAndCelestials(ctx, w, h, data, t) {
  const { clock, oceanPollution, reputation, alert } = data;
  const horizonY = h * 0.62;
  const palette = getSkyPalette(clock.hour, clock.minute, oceanPollution);

  const grad = ctx.createLinearGradient(0, 0, 0, horizonY);
  grad.addColorStop(0, palette.topColor);
  grad.addColorStop(1, palette.botColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, horizonY + 4);

  // 夜晚闪烁星空
  if (palette.nightFactor > 0.2) {
    ctx.save();
    for (let i = 0; i < 42; i++) {
      const sx = ((i * 173.7) % 1) * w;
      const sy = ((i * 97.3) % 1) * (horizonY * 0.72);
      const twinkle = 0.4 + 0.6 * Math.sin(t * 2.2 + i * 1.9);
      ctx.fillStyle = `rgba(226, 232, 240, ${(palette.nightFactor * twinkle * 0.85).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, i % 5 === 0 ? 1.8 : 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 太阳与月亮轨道
  const hourFloat = clock.hour + clock.minute / 60;
  if (hourFloat >= 6 && hourFloat < 19) {
    const progress = (hourFloat - 6) / 13;
    const sunX = w * (0.12 + progress * 0.76);
    const sunY = horizonY * (0.78 - Math.sin(progress * Math.PI) * 0.62);
    const sunGlow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 44);
    sunGlow.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
    sunGlow.addColorStop(0.4, 'rgba(250, 204, 21, 0.35)');
    sunGlow.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = sunGlow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 15, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const nightHour = hourFloat >= 19 ? hourFloat - 19 : hourFloat + 5;
    const progress = nightHour / 11;
    const moonX = w * (0.15 + progress * 0.7);
    const moonY = horizonY * (0.72 - Math.sin(progress * Math.PI) * 0.55);
    ctx.save();
    ctx.fillStyle = '#e2e8f0';
    ctx.shadowColor = 'rgba(148, 163, 184, 0.6)';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = palette.topColor;
    ctx.beginPath();
    ctx.arc(moonX + 5, moonY - 3, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 漂浮云朵
  ctx.save();
  const cloudAlpha = lerp(0.55, 0.16, palette.nightFactor);
  const cloudColor =
    oceanPollution > 55
      ? `rgba(187, 247, 208, ${cloudAlpha.toFixed(2)})`
      : `rgba(241, 245, 249, ${cloudAlpha.toFixed(2)})`;
  ctx.fillStyle = cloudColor;
  for (let i = 0; i < 4; i++) {
    const cx = ((w * 0.25 * i + t * (8 + i * 2.5)) % (w + 140)) - 70;
    const cy = 28 + (i % 3) * 26;
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, Math.PI * 2);
    ctx.arc(cx + 16, cy - 5, 20, 0, Math.PI * 2);
    ctx.arc(cx + 34, cy, 14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 高环保声望时盘旋的海鸥
  if (reputation >= 300 && oceanPollution < 60) {
    const birdCount = reputation >= 3000 ? 5 : 2;
    ctx.save();
    ctx.strokeStyle = palette.nightFactor > 0.6 ? '#cbd5e1' : '#f8fafc';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < birdCount; i++) {
      const bx = ((w * 0.5 + i * 75 + t * (28 + i * 5)) % (w + 60)) - 30;
      const by = 46 + i * 14 + Math.sin(t * 3 + i) * 6;
      const wing = Math.sin(t * 7 + i * 2) * 4;
      ctx.beginPath();
      ctx.moveTo(bx - 7, by + wing);
      ctx.quadraticCurveTo(bx - 2, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 2, by - 4, bx + 7, by + wing);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 舆论警报极高时天空泛起警灯红晕
  if (alert >= 75) {
    const pulse = 0.08 + 0.1 * Math.abs(Math.sin(t * 6));
    ctx.fillStyle = `rgba(244, 63, 94, ${pulse.toFixed(2)})`;
    ctx.fillRect(0, 0, w, horizonY);
  }

  return palette;
}

function drawCoolingTower(ctx, x, baseY, scale, activeSteam, t, seed, isNight, polluted) {
  const tw = 44 * scale;
  const th = 72 * scale;

  // 蒸汽团（仅在运行且开启自动产水或有产水活动时飘动）
  if (activeSteam > 0) {
    ctx.save();
    const puffs = Math.min(6, 2 + Math.floor(activeSteam));
    for (let i = 0; i < puffs; i++) {
      const cycle = (t * 0.45 + seed * 0.37 + i / puffs) % 1;
      const px = x + Math.sin(cycle * 5 + seed) * 10 + cycle * 22;
      const py = baseY - th - 6 - cycle * 58 * scale;
      const rad = (8 + cycle * 18) * scale;
      const alpha = (1 - cycle) * 0.48;
      ctx.fillStyle = polluted
        ? `rgba(190, 242, 100, ${alpha.toFixed(2)})`
        : `rgba(226, 232, 240, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 双曲线冷却塔塔身
  ctx.save();
  const bodyGrad = ctx.createLinearGradient(x - tw * 0.5, baseY, x + tw * 0.5, baseY);
  bodyGrad.addColorStop(0, isNight ? '#334155' : '#64748b');
  bodyGrad.addColorStop(0.45, isNight ? '#475569' : '#94a3b8');
  bodyGrad.addColorStop(1, isNight ? '#1e293b' : '#475569');
  ctx.fillStyle = bodyGrad;

  ctx.beginPath();
  ctx.moveTo(x - tw * 0.56, baseY);
  ctx.quadraticCurveTo(x - tw * 0.3, baseY - th * 0.52, x - tw * 0.38, baseY - th);
  ctx.lineTo(x + tw * 0.38, baseY - th);
  ctx.quadraticCurveTo(x + tw * 0.3, baseY - th * 0.52, x + tw * 0.56, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // 塔顶红白警示环
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(x - tw * 0.36, baseY - th + 4, tw * 0.72, 4 * scale);

  // 核能标志
  ctx.fillStyle = isNight ? '#bef264' : '#facc15';
  ctx.font = `bold ${Math.round(11 * scale)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('☢', x, baseY - th * 0.42);
  ctx.restore();
}

function drawPlantBuildings(ctx, w, h, data, t, palette) {
  const {
    autoProdLv,
    unitRewardLv,
    cleanLvSum,
    reputation,
    oceanPollution,
    alert,
    isStarted,
    isShutdown,
  } = data;

  const groundY = h * 0.68;
  const coastX = w * 0.58;
  const isNight = palette.nightFactor > 0.45;
  const isPlantOperating = isStarted && !isShutdown;

  // 沿海厂区混凝土基座与悬崖
  ctx.save();
  const landGrad = ctx.createLinearGradient(0, groundY - 12, 0, h);
  landGrad.addColorStop(0, cleanLvSum >= 6 ? '#1e3a2f' : '#334155');
  landGrad.addColorStop(1, '#0f172a');
  ctx.fillStyle = landGrad;
  ctx.beginPath();
  ctx.moveTo(0, groundY - 8);
  ctx.lineTo(coastX - 18, groundY - 8);
  ctx.lineTo(coastX + 18, groundY + 18);
  ctx.lineTo(coastX + 26, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // 地面警示边线
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(8, groundY - 5);
  ctx.lineTo(coastX - 20, groundY - 5);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // 1. 冷却塔群（随「自动核反应控制堆」等级从 1 座小塔进化成 3 座巨塔 + 聚变穹顶；停产时停止冒蒸汽）
  const steamPower = isPlantOperating ? Math.max(0.5, autoProdLv) : 0;
  const pollutedSteam = oceanPollution > 55;

  if (autoProdLv >= 5) {
    drawCoolingTower(ctx, w * 0.08, groundY - 8, 0.78, steamPower, t, 1, isNight, pollutedSteam);
  }
  drawCoolingTower(
    ctx,
    w * 0.16,
    groundY - 8,
    autoProdLv >= 3 ? 1.05 : 0.75,
    steamPower,
    t,
    2,
    isNight,
    pollutedSteam
  );
  if (autoProdLv >= 2) {
    drawCoolingTower(
      ctx,
      w * 0.25,
      groundY - 8,
      autoProdLv >= 7 ? 1.15 : 0.9,
      steamPower,
      t,
      3,
      isNight,
      pollutedSteam
    );
  }

  // 主厂房 & 聚变核心穹顶
  const plantX = w * 0.05;
  const plantW = w * (autoProdLv >= 6 ? 0.26 : 0.19);
  const plantH = autoProdLv >= 4 ? 54 : 38;
  ctx.save();
  ctx.fillStyle = isNight ? '#1e293b' : '#475569';
  ctx.fillRect(plantX, groundY - 8 - plantH, plantW, plantH);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(plantX, groundY - 8 - plantH, plantW, plantH);

  // 高等级反应堆发光穹顶
  if (autoProdLv >= 4) {
    const domeX = plantX + plantW * 0.5;
    const domeY = groundY - 8 - plantH;
    const domeR = autoProdLv >= 8 ? 26 : 18;
    const glow = ctx.createRadialGradient(domeX, domeY - 4, 2, domeX, domeY - 4, domeR * 1.4);
    glow.addColorStop(0, 'rgba(56, 189, 248, 0.95)');
    glow.addColorStop(0.5, 'rgba(34, 211, 238, 0.35)');
    glow.addColorStop(1, 'rgba(34, 211, 238, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(domeX, domeY, domeR * 1.4, Math.PI, 0);
    ctx.fill();

    ctx.fillStyle = '#0ea5e9';
    ctx.beginPath();
    ctx.arc(domeX, domeY, domeR, Math.PI, 0);
    ctx.fill();
  }

  // 厂房发光窗户
  const winCols = Math.max(3, Math.floor(plantW / 24));
  for (let i = 0; i < winCols; i++) {
    ctx.fillStyle = isNight ? '#fde047' : '#cbd5e1';
    ctx.fillRect(plantX + 10 + i * 22, groundY - 8 - plantH + 14, 12, 9);
    if (plantH > 44) {
      ctx.fillRect(plantX + 10 + i * 22, groundY - 8 - plantH + 29, 12, 9);
    }
  }

  // 厂区招牌（随「并网高价电表改造」等级越来越豪华）
  const signText = translate('scene.canvasPlantSign');
  ctx.font = 'bold 9px "Microsoft YaHei", system-ui, sans-serif';
  const signW = Math.max(
    unitRewardLv >= 4 ? 116 : 96,
    Math.ceil(ctx.measureText(signText).width + 14)
  );
  const signX = plantX + 8;
  const signY = groundY - 8 - plantH - 18;
  ctx.fillStyle = unitRewardLv >= 6 ? '#042f2e' : '#0f172a';
  ctx.strokeStyle = unitRewardLv >= 6 ? '#2dd4bf' : unitRewardLv >= 2 ? '#a3e635' : '#64748b';
  ctx.lineWidth = unitRewardLv >= 4 ? 2 : 1.2;
  ctx.fillRect(signX, signY, signW, 15);
  ctx.strokeRect(signX, signY, signW, 15);
  ctx.fillStyle = unitRewardLv >= 6 ? '#5eead4' : '#bef264';
  ctx.textAlign = 'center';
  ctx.fillText(signText, signX + signW / 2, signY + 10.5);

  // 2. 高压输电铁塔（随「单升基础报酬」等级出现与进化）
  if (unitRewardLv >= 1) {
    const pylonCount = unitRewardLv >= 6 ? 2 : 1;
    for (let p = 0; p < pylonCount; p++) {
      const px = w * (0.04 + p * 0.27);
      const py = groundY - 8;
      const ph = 46 + Math.min(24, unitRewardLv * 2.5);
      ctx.strokeStyle = isNight ? '#94a3b8' : '#334155';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(px - 8, py);
      ctx.lineTo(px, py - ph);
      ctx.lineTo(px + 8, py);
      ctx.moveTo(px - 12, py - ph * 0.72);
      ctx.lineTo(px + 12, py - ph * 0.72);
      ctx.moveTo(px - 9, py - ph * 0.45);
      ctx.lineTo(px + 9, py - ph * 0.45);
      ctx.stroke();

      // 高级并网电弧火花
      if (unitRewardLv >= 4 && isPlantOperating) {
        const spark = Math.sin(t * 14 + p * 3) > 0.35;
        if (spark) {
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(px, py - ph, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  // 3. 科技流环保设施（随正规科技与环保声望生长：风力发电机 + 绿树 + 环保净水塔）
  if (cleanLvSum >= 1 || reputation >= 300) {
    const ecoX = w * 0.32;
    const ecoY = groundY - 8;

    // 环保风力发电机
    const poleH = cleanLvSum >= 8 ? 58 : 44;
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(ecoX, ecoY);
    ctx.lineTo(ecoX, ecoY - poleH);
    ctx.stroke();

    const spin = isPlantOperating ? t * (2.5 + cleanLvSum * 0.12) : 0.4;
    ctx.save();
    ctx.translate(ecoX, ecoY - poleH);
    ctx.rotate(spin);
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2.2;
    for (let b = 0; b < 3; b++) {
      ctx.rotate((Math.PI * 2) / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -16);
      ctx.stroke();
    }
    ctx.restore();

    // 高科技净水塔（正规 T3+）
    if (cleanLvSum >= 7) {
      ctx.fillStyle = '#065f46';
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 1.5;
      ctx.fillRect(ecoX + 12, ecoY - 34, 18, 34);
      ctx.strokeRect(ecoX + 12, ecoY - 34, 18, 34);
      ctx.fillStyle = '#6ee7b7';
      ctx.fillRect(ecoX + 15, ecoY - 26, 12, 16);
    }

    // 绿树与环保锦旗
    if (reputation >= 300) {
      const trees = reputation >= 3000 ? 3 : 1;
      for (let tr = 0; tr < trees; tr++) {
        const tx = ecoX - 18 - tr * 14;
        ctx.fillStyle = '#78350f';
        ctx.fillRect(tx - 2, ecoY - 12, 4, 12);
        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.arc(tx, ecoY - 17, 8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 4. 屋顶警报旋转红灯（高警报时狂闪）
  if (alert >= 45) {
    const sirenX = plantX + plantW - 10;
    const sirenY = groundY - 8 - plantH - 5;
    const flash = Math.sin(t * (alert >= 75 ? 14 : 7)) > 0;
    ctx.fillStyle = flash ? '#f43f5e' : '#881337';
    ctx.beginPath();
    ctx.arc(sirenX, sirenY, 4.5, 0, Math.PI * 2);
    ctx.fill();
    if (flash) {
      const sGlow = ctx.createRadialGradient(sirenX, sirenY, 2, sirenX, sirenY, 22);
      sGlow.addColorStop(0, 'rgba(244, 63, 94, 0.85)');
      sGlow.addColorStop(1, 'rgba(244, 63, 94, 0)');
      ctx.fillStyle = sGlow;
      ctx.beginPath();
      ctx.arc(sirenX, sirenY, 22, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawWastewaterTank(ctx, w, h, data, t) {
  const { tankCapLv, fillRatio, isOverflowing, isStarted, isShutdown } = data;
  const groundY = h * 0.68 - 8;
  const tankX = w * 0.43;

  ctx.save();
  // 储罐造型随「违建储罐扩容」等级肉眼可见膨胀进化
  const isSphere = tankCapLv >= 6;
  const isTwin = tankCapLv >= 3 && tankCapLv < 6;
  const tankW = isSphere ? 58 : isTwin ? 52 : 34 + tankCapLv * 4;
  const tankH = isSphere ? 58 : 42 + Math.min(20, tankCapLv * 3.5);

  const drawLiquidInside = (clipFn, topY, height) => {
    ctx.save();
    clipFn();
    ctx.clip();
    const fillH = height * Math.max(0, Math.min(1, fillRatio));
    const liqY = topY + height - fillH;

    const liqGrad = ctx.createLinearGradient(0, liqY, 0, topY + height);
    if (isOverflowing) {
      liqGrad.addColorStop(0, '#fb7185');
      liqGrad.addColorStop(1, '#dc2626');
    } else {
      liqGrad.addColorStop(0, '#a3e635');
      liqGrad.addColorStop(1, '#15803d');
    }
    ctx.fillStyle = liqGrad;
    ctx.fillRect(tankX - tankW, liqY, tankW * 2, fillH + 4);

    // 罐内咕嘟冒泡
    if (fillH > 6) {
      ctx.fillStyle = 'rgba(236, 252, 203, 0.65)';
      for (let i = 0; i < 4; i++) {
        const bx = tankX - tankW * 0.28 + ((i * 17) % (tankW * 0.56));
        const by = topY + height - ((t * 18 + i * 13) % Math.max(8, fillH));
        ctx.beginPath();
        ctx.arc(bx, by, 2 + (i % 2), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  };

  if (isSphere) {
    // 巨型球形高压核废水罐（Lv.6+）
    const cy = groundY - tankH * 0.56;
    const r = tankW * 0.52;
    // 支架
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(tankX - r * 0.7, cy + r * 0.5);
    ctx.lineTo(tankX - r * 0.85, groundY);
    ctx.moveTo(tankX + r * 0.7, cy + r * 0.5);
    ctx.lineTo(tankX + r * 0.85, groundY);
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(tankX, cy, r, 0, Math.PI * 2);
    ctx.fill();

    drawLiquidInside(
      () => {
        ctx.beginPath();
        ctx.arc(tankX, cy, r - 2, 0, Math.PI * 2);
      },
      cy - r,
      r * 2
    );

    ctx.strokeStyle = isOverflowing ? '#f43f5e' : '#38bdf8';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(tankX, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // 圆柱 / 联排储罐（Lv.0 ~ Lv.5）
    const leftX = tankX - tankW / 2;
    const topY = groundY - tankH;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(leftX, topY, tankW, tankH);

    drawLiquidInside(
      () => {
        ctx.beginPath();
        ctx.rect(leftX + 2, topY + 2, tankW - 4, tankH - 4);
      },
      topY,
      tankH
    );

    ctx.strokeStyle = isOverflowing ? '#f43f5e' : '#94a3b8';
    ctx.lineWidth = 2.2;
    ctx.strokeRect(leftX, topY, tankW, tankH);

    if (isTwin) {
      ctx.beginPath();
      ctx.moveTo(tankX, topY);
      ctx.lineTo(tankX, groundY);
      ctx.stroke();
    }
  }

  // 爆仓喷涌绿水特效（停产查封时停止喷涌）
  if (isStarted && !isShutdown && isOverflowing) {
    ctx.strokeStyle = '#bef264';
    ctx.lineWidth = 3;
    for (let s = -1; s <= 1; s += 2) {
      const splash = Math.sin(t * 12 + s) * 6;
      ctx.beginPath();
      ctx.moveTo(tankX + s * 6, groundY - tankH);
      ctx.quadraticCurveTo(
        tankX + s * 22,
        groundY - tankH - 18 + splash,
        tankX + s * 32,
        groundY
      );
      ctx.stroke();
    }
  }

  // 储罐下方标签
  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 9px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    translate('scene.canvasTankLabel', { pct: Math.round(fillRatio * 100) }),
    tankX,
    groundY + 12
  );
  ctx.restore();
}

function drawDumpPipeAndShoreActors(ctx, w, h, data, t) {
  const { activeAutoDumpPerSec, isStarted, isShutdown, dumpPrLv, alert } = data;
  const groundY = h * 0.68;
  const coastX = w * 0.58;

  ctx.save();
  // 伸向大海的偷排暗管
  const pipeY = groundY + 6;
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.5;
  ctx.fillRect(w * 0.46, pipeY - 5, coastX - w * 0.46 + 26, 10);
  ctx.strokeRect(w * 0.46, pipeY - 5, coastX - w * 0.46 + 26, 10);

  // 暗管正在自动偷排时喷出荧光绿水流（监管停产封条期间立刻止水！）
  if (isStarted && !isShutdown && activeAutoDumpPerSec > 0) {
    const streamX = coastX + 26;
    const flowW = Math.min(11, 4 + Math.log10(1 + activeAutoDumpPerSec) * 2.2);
    ctx.strokeStyle = '#84cc16';
    ctx.lineWidth = flowW;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(streamX, pipeY);
    ctx.quadraticCurveTo(streamX + 18, pipeY + 4, streamX + 24, groundY + 34);
    ctx.stroke();

    // 水花泡沫
    ctx.fillStyle = 'rgba(217, 249, 157, 0.85)';
    for (let i = 0; i < 4; i++) {
      const r = 3 + ((t * 14 + i * 3) % 7);
      ctx.beginPath();
      ctx.arc(streamX + 22 + (i - 1.5) * 6, groundY + 32, r * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 鞠躬道歉公关部小人（买了 dump_2 后出现，整齐 90 度鞠躬！）
  if (dumpPrLv >= 1) {
    const count = Math.min(3, dumpPrLv);
    const baseX = w * 0.36;
    const baseY = groundY - 8;
    for (let i = 0; i < count; i++) {
      const px = baseX + i * 16;
      const bowAngle = Math.max(0, Math.sin(t * 3.2 + i * 0.4)) * 1.15;
      ctx.save();
      ctx.translate(px, baseY);
      // 腿
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-2, 0);
      ctx.lineTo(-2, -8);
      ctx.moveTo(2, 0);
      ctx.lineTo(2, -8);
      ctx.stroke();
      // 鞠躬上半身
      ctx.translate(0, -8);
      ctx.rotate(bowAngle);
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -8);
      ctx.stroke();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(0, -11, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (Math.sin(t * 1.6) > 0.2) {
      const sorryText = translate('scene.canvasPrSorry');
      ctx.font = '8px "Microsoft YaHei", system-ui, sans-serif';
      const bubbleW = Math.max(54, Math.ceil(ctx.measureText(sorryText).width + 12));
      const bubbleCenter = baseX + 17;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(bubbleCenter - bubbleW / 2, baseY - 34, bubbleW, 13);
      ctx.fillStyle = '#fef08a';
      ctx.textAlign = 'center';
      ctx.fillText(sorryText, bubbleCenter, baseY - 25);
    }
  }

  // 记者长枪短炮与闪光灯（舆论警报 ≥ 35% 出现）
  if (alert >= 35) {
    const repX = w * 0.29;
    const repY = groundY - 8;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(repX - 4, repY - 14, 8, 14);
    ctx.fillStyle = '#fca5a5';
    ctx.beginPath();
    ctx.arc(repX, repY - 18, 3.5, 0, Math.PI * 2);
    ctx.fill();
    // 相机
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(repX + 3, repY - 16, 6, 4);
    // 闪光灯频闪
    if (Math.sin(t * 11) > 0.72) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.beginPath();
      ctx.arc(repX + 10, repY - 14, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawOceanAndCreatures(ctx, w, h, data, t, palette) {
  const { oceanPollution, dumpBargeLv, activeAutoDumpPerSec, isStarted, isShutdown } = data;
  const seaTop = h * 0.62;
  const coastX = w * 0.56;
  const pol = Math.min(1, oceanPollution / 100);
  const isNight = palette.nightFactor > 0.45;

  // 海水颜色随污染度从湛蓝 → 青绿 → 荧光毒绿 → 霓虹紫绿废土
  const cleanTop = isNight ? [14, 48, 92] : [14, 116, 184];
  const cleanBot = isNight ? [8, 26, 56] : [12, 74, 110];
  const midTop = [32, 168, 112];
  const midBot = [18, 94, 68];
  const toxicTop = isNight ? [132, 238, 42] : [132, 204, 22];
  const toxicBot = isNight ? [64, 24, 110] : [54, 83, 20];

  const topCol =
    pol < 0.45
      ? lerpColor(cleanTop, midTop, pol / 0.45)
      : lerpColor(midTop, toxicTop, (pol - 0.45) / 0.55);
  const botCol =
    pol < 0.45
      ? lerpColor(cleanBot, midBot, pol / 0.45)
      : lerpColor(midBot, toxicBot, (pol - 0.45) / 0.55);

  ctx.save();
  const seaGrad = ctx.createLinearGradient(0, seaTop, 0, h);
  seaGrad.addColorStop(0, topCol);
  seaGrad.addColorStop(1, botCol);
  ctx.fillStyle = seaGrad;
  ctx.fillRect(coastX - 10, seaTop, w - coastX + 12, h - seaTop);

  // 夜晚高污染荧光海面发光特效
  if (isNight && pol > 0.15) {
    const glowGrad = ctx.createLinearGradient(0, seaTop - 20, 0, seaTop + 35);
    glowGrad.addColorStop(0, 'rgba(163, 230, 53, 0)');
    glowGrad.addColorStop(0.5, `rgba(163, 230, 53, ${(pol * 0.35).toFixed(2)})`);
    glowGrad.addColorStop(1, 'rgba(163, 230, 53, 0)');
    ctx.fillStyle = glowGrad;
    ctx.fillRect(coastX, seaTop - 20, w - coastX, 55);
  }

  // 动态波浪线
  for (let layer = 0; layer < 3; layer++) {
    ctx.beginPath();
    const yBase = seaTop + 10 + layer * 22;
    ctx.moveTo(coastX, yBase);
    for (let x = coastX; x <= w; x += 14) {
      const y = yBase + Math.sin(x * 0.04 + t * (2 + layer * 0.6) + layer) * 3.5;
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle =
      pol > 0.35
        ? `rgba(217, 249, 157, ${(0.35 - layer * 0.08).toFixed(2)})`
        : `rgba(186, 230, 253, ${(0.35 - layer * 0.08).toFixed(2)})`;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  // 深夜排污驳船（买了 dump_3 后在远海漂浮！）
  if (dumpBargeLv >= 1) {
    const bx = w * 0.8 + Math.sin(t * 0.6) * 26;
    const by = seaTop + 8 + Math.sin(t * 2.1) * 2.5;
    ctx.save();
    ctx.translate(bx, by);
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(-26, 0);
    ctx.lineTo(26, 0);
    ctx.lineTo(20, 9);
    ctx.lineTo(-20, 9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.fillRect(-14, -9, 18, 9);
    ctx.fillStyle = '#84cc16';
    ctx.fillRect(6, -7, 10, 7);
    if (isStarted && !isShutdown && activeAutoDumpPerSec > 0) {
      ctx.strokeStyle = '#a3e635';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(12, 4);
      ctx.lineTo(14, 24);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 海洋生物演化：普通银鱼 → 三眼荧光鱼 → 荧光水母 → 巨型海怪触手剪影
  if (oceanPollution < 18) {
    // 正常小银鱼
    for (let f = 0; f < 3; f++) {
      const fx = coastX + 40 + ((f * 90 + t * 22) % Math.max(80, w - coastX - 60));
      const fy = seaTop + 34 + f * 18 + Math.sin(t * 3 + f) * 4;
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.ellipse(fx, fy, 7, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(fx - 7, fy);
      ctx.lineTo(fx - 12, fy - 4);
      ctx.lineTo(fx - 12, fy + 4);
      ctx.closePath();
      ctx.fill();
    }
  }

  if (oceanPollution >= 5) {
    // 三眼荧光鱼！
    const fishCount = oceanPollution >= 40 ? 5 : 3;
    for (let f = 0; f < fishCount; f++) {
      const fx = coastX + 35 + ((f * 78 + t * (26 + f * 4)) % Math.max(80, w - coastX - 55));
      const fy = seaTop + 28 + (f % 3) * 22 + Math.sin(t * 3.5 + f * 2) * 5;
      ctx.save();
      ctx.translate(fx, fy);
      ctx.fillStyle = '#bef264';
      ctx.shadowColor = '#84cc16';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.ellipse(0, 0, 10, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      // 尾巴
      ctx.beginPath();
      ctx.moveTo(-9, 0);
      ctx.lineTo(-15, -5);
      ctx.lineTo(-15, 5);
      ctx.closePath();
      ctx.fill();
      // 标志性三只眼！
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(4, -2, 1.3, 0, Math.PI * 2);
      ctx.arc(6.5, 0.5, 1.3, 0, Math.PI * 2);
      ctx.arc(2.5, 1.5, 1.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  if (oceanPollution >= 30) {
    // 荧光变异水母 & 冒泡毒液
    for (let j = 0; j < 3; j++) {
      const jx = coastX + 60 + j * ((w - coastX - 90) / 3);
      const jy = seaTop + 44 + Math.sin(t * 2 + j * 1.8) * 10;
      ctx.save();
      ctx.fillStyle = 'rgba(217, 70, 239, 0.72)';
      ctx.beginPath();
      ctx.arc(jx, jy, 9, Math.PI, 0);
      ctx.fill();
      ctx.strokeStyle = 'rgba(232, 121, 249, 0.75)';
      ctx.lineWidth = 1.4;
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath();
        ctx.moveTo(jx + k * 4, jy);
        ctx.lineTo(jx + k * 4 + Math.sin(t * 5 + k) * 3, jy + 12);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  if (oceanPollution >= 65) {
    // 荧光废土深海巨怪多眼剪影
    const mx = w * 0.87;
    const my = seaTop + 18 + Math.sin(t * 1.4) * 4;
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    ctx.beginPath();
    ctx.arc(mx, my + 8, 22, Math.PI, 0);
    ctx.fill();
    // 发光四眼
    ctx.fillStyle = '#facc15';
    for (let e = -1.5; e <= 1.5; e += 1) {
      ctx.beginPath();
      ctx.arc(mx + e * 7, my + 1, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

export function getProtagonistStage(mutation, drinkLvSum) {
  if (mutation >= 50000 || drinkLvSum >= 21) return 4;
  if (mutation >= 8000 || drinkLvSum >= 14) return 3;
  if (mutation >= 900 || drinkLvSum >= 7) return 2;
  if (mutation >= 120 || drinkLvSum >= 1) return 1;
  return 0;
}

function drawProtagonist(ctx, w, h, data, t) {
  const { mutation, drinkLvSum, isStarted } = data;
  const stage = getProtagonistStage(mutation, drinkLvSum);
  const baseX = w * 0.54;
  const baseY = h * 0.68 - 6;

  const bob = isStarted ? Math.sin(t * (stage >= 3 ? 2.4 : 4)) * (stage >= 3 ? 3 : 1.5) : 0;

  ctx.save();
  ctx.translate(baseX, baseY + bob);

  if (stage === 4) {
    // 阶段 4：遮天蔽日的巨型克苏鲁/哥斯拉核能怪兽！
    const glow = ctx.createRadialGradient(0, -68, 12, 0, -68, 92);
    glow.addColorStop(0, 'rgba(163, 230, 53, 0.55)');
    glow.addColorStop(0.6, 'rgba(168, 85, 247, 0.25)');
    glow.addColorStop(1, 'rgba(163, 230, 53, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -68, 92, 0, Math.PI * 2);
    ctx.fill();

    // 背后狂舞的巨型荧光触手
    for (let i = -3; i <= 3; i++) {
      if (i === 0) continue;
      const sway = Math.sin(t * 3.5 + i * 1.1) * 14;
      ctx.strokeStyle = i % 2 === 0 ? '#84cc16' : '#a855f7';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(i * 7, -45);
      ctx.quadraticCurveTo(i * 22 + sway, -82, i * 30 - sway * 0.5, -112);
      ctx.stroke();
    }

    // 哥斯拉发光核能背鳍
    ctx.fillStyle = '#bef264';
    for (let f = 0; f < 4; f++) {
      ctx.beginPath();
      ctx.moveTo(-26, -30 - f * 18);
      ctx.lineTo(-42 - (f % 2) * 6, -38 - f * 18);
      ctx.lineTo(-22, -44 - f * 18);
      ctx.closePath();
      ctx.fill();
    }

    // 巨兽身躯
    ctx.fillStyle = '#3f6212';
    ctx.strokeStyle = '#bef264';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, -48, 34, 48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 巨兽头颅
    ctx.fillStyle = '#4d7c0f';
    ctx.beginPath();
    ctx.arc(0, -104, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 血盆黑洞吞噬漩涡巨口
    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.arc(0, -96, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, -96, 13 + Math.sin(t * 10) * 2, t * 4, t * 4 + Math.PI * 1.4);
    ctx.stroke();

    // 发光三眼
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(-9, -110, 4, 0, Math.PI * 2);
    ctx.arc(9, -110, 4, 0, Math.PI * 2);
    ctx.arc(0, -117, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // 喜剧点睛：头顶依然卡着开局那顶迷你黄色安全帽！
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(8, -125, 8, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(-2, -125, 20, 2.5);
  } else {
    // 阶段 0 ~ 3：从普通打工人一路变异到八爪触手怪
    const scale = [1, 1.15, 1.4, 1.75][stage];
    ctx.scale(scale, scale);

    // 阶段 1+ 发光荧光光环
    if (stage >= 1) {
      const auraR = stage >= 3 ? 34 : 24;
      const glow = ctx.createRadialGradient(0, -20, 4, 0, -20, auraR);
      glow.addColorStop(0, `rgba(163, 230, 53, ${(0.22 + stage * 0.14).toFixed(2)})`);
      glow.addColorStop(1, 'rgba(163, 230, 53, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, -20, auraR, 0, Math.PI * 2);
      ctx.fill();
    }

    // 阶段 3：背后八爪负压吸管触手！
    if (stage >= 3) {
      for (let i = -3; i <= 3; i++) {
        if (i === 0) continue;
        const sway = Math.sin(t * 4.5 + i) * 6;
        ctx.strokeStyle = '#84cc16';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(i * 2, -22);
        ctx.quadraticCurveTo(i * 10 + sway, -34, i * 14, -18 + sway * 0.6);
        ctx.stroke();
      }
    }

    // 腿
    ctx.strokeStyle = stage >= 2 ? '#4d7c0f' : '#1e3a8a';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(-4, -12);
    ctx.moveTo(4, 0);
    ctx.lineTo(4, -12);
    ctx.stroke();

    // 躯干（工装 → 荧光变异皮肤）
    ctx.fillStyle = stage >= 2 ? '#65a30d' : stage === 1 ? '#1d4ed8' : '#2563eb';
    ctx.beginPath();
    ctx.roundRect(-8, -28, 16, 17, 4);
    ctx.fill();

    // 阶段 2+ 钛合金耐蚀胃袋窗口！
    if (stage >= 2) {
      ctx.fillStyle = '#cbd5e1';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, -18, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#a3e635';
      ctx.beginPath();
      ctx.arc(0, -17, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // 手臂 & 阶段 1+ 长出第三只手举荧光大杯！
    const skinColor = stage === 0 ? '#fde68a' : stage === 1 ? '#d9f99d' : '#a3e635';
    ctx.strokeStyle = skinColor;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-8, -24);
    ctx.lineTo(-14, -17);
    ctx.moveTo(8, -24);
    ctx.lineTo(14, -20);
    ctx.stroke();

    // 手里拿着的荧光废水杯
    ctx.fillStyle = '#bef264';
    ctx.fillRect(12, -25, 5, 6);

    if (stage >= 1) {
      // 左腋下长出的第三只手！
      ctx.strokeStyle = '#bef264';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-8, -20);
      ctx.lineTo(-17, -26 + Math.sin(t * 6) * 2);
      ctx.stroke();
      ctx.fillStyle = '#a3e635';
      ctx.fillRect(-21, -30 + Math.sin(t * 6) * 2, 5, 6);
    }

    // 头部
    ctx.fillStyle = skinColor;
    ctx.beginPath();
    ctx.arc(0, -35, 7.5, 0, Math.PI * 2);
    ctx.fill();

    // 眼睛（阶段 3 长出第三只额眼！）
    ctx.fillStyle = stage >= 2 ? '#fef08a' : '#0f172a';
    ctx.beginPath();
    ctx.arc(-2.6, -35, 1.3, 0, Math.PI * 2);
    ctx.arc(2.6, -35, 1.3, 0, Math.PI * 2);
    if (stage >= 3) {
      ctx.arc(0, -39, 1.5, 0, Math.PI * 2);
    }
    ctx.fill();

    // 打工人黄色安全帽
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(0, -39, 8.2, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(-10, -39, 20, 2.2);
  }
  ctx.restore();
}

/**
 * 主渲染入口
 */
export function renderNuclearScene(ctx, width, height, data, animTimeSec) {
  ctx.clearRect(0, 0, width, height);

  const palette = drawSkyAndCelestials(ctx, width, height, data, animTimeSec);
  drawOceanAndCreatures(ctx, width, height, data, animTimeSec, palette);
  drawPlantBuildings(ctx, width, height, data, animTimeSec, palette);
  drawWastewaterTank(ctx, width, height, data, animTimeSec);
  drawDumpPipeAndShoreActors(ctx, width, height, data, animTimeSec);
  drawProtagonist(ctx, width, height, data, animTimeSec);

  // Phase 4 联动：监管停产期间在 2D 画面上斜贴醒目的监管封条！
  if (data.isShutdown) {
    ctx.save();
    ctx.fillStyle = 'rgba(136, 19, 55, 0.22)';
    ctx.fillRect(0, 0, width, height);
    ctx.translate(width * 0.34, height * 0.45);
    ctx.rotate(-0.14);
    const sealText = translate('scene.canvasSealText');
    ctx.font = 'bold 12px "Microsoft YaHei", system-ui, sans-serif';
    const sealW = Math.max(300, Math.ceil(ctx.measureText(sealText).width + 32));
    ctx.fillStyle = '#e11d48';
    ctx.fillRect(-sealW / 2, -14, sealW, 28);
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2;
    ctx.strokeRect(-sealW / 2, -14, sealW, 28);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText(sealText, 0, 5);
    ctx.restore();
  }
}
