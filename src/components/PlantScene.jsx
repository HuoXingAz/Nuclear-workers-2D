import { useEffect, useMemo, useRef } from 'react';
import { getProtagonistStage, renderNuclearScene } from '../scene/renderScene';
import { t } from '../i18n';

function sumRouteLevels(routeObj = {}) {
  return Object.values(routeObj).reduce((acc, v) => acc + (v || 0), 0);
}

export default function PlantScene({ gameState, derived, isStarted }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);

  const sceneData = useMemo(() => {
    const infra = gameState.upgrades?.infra || {};
    const cleanLvSum = sumRouteLevels(gameState.upgrades?.clean);
    const drinkLvSum = sumRouteLevels(gameState.upgrades?.drink);
    const dumpPrLv = gameState.upgrades?.dump?.dump_2 || 0;
    const dumpBargeLv = gameState.upgrades?.dump?.dump_3 || 0;

    return {
      isStarted,
      isShutdown: derived.isShutdown,
      clock: derived.clock,
      fillRatio: derived.fillRatio,
      isOverflowing: derived.isOverflowing,
      oceanPollution: derived.oceanPollution,
      reputation: gameState.reputation,
      alert: gameState.alert,
      mutation: gameState.mutation,
      activeAutoDumpPerSec: derived.activeAutoDumpPerSec,
      autoProdLv: infra.infra_auto_prod || 0,
      tankCapLv: infra.infra_tank_cap || 0,
      unitRewardLv: infra.infra_unit_reward || 0,
      cleanLvSum,
      drinkLvSum,
      dumpPrLv,
      dumpBargeLv,
    };
  }, [derived, gameState, isStarted]);

  const dataRef = useRef(sceneData);
  dataRef.current = sceneData;

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let width = container.clientWidth || 800;
    let height = 270;

    const resize = () => {
      const nextW = Math.max(320, Math.floor(container.clientWidth || 800));
      const nextH = nextW < 640 ? 220 : 270;
      width = nextW;
      height = nextH;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;
    const startPerf = performance.now();

    const frame = (now) => {
      const animSec = (now - startPerf) / 1000;
      renderNuclearScene(ctx, width, height, dataRef.current, animSec);
      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const heroStage = getProtagonistStage(sceneData.mutation, sceneData.drinkLvSum);
  const heroStageText = t(`scene.heroStage${heroStage}`);
  const oceanStageText =
    sceneData.oceanPollution >= 65
      ? t('scene.oceanStage3')
      : sceneData.oceanPollution >= 30
        ? t('scene.oceanStage2')
        : sceneData.oceanPollution >= 5
          ? t('scene.oceanStage1')
          : t('scene.oceanStage0');
  const plantStageText =
    sceneData.autoProdLv >= 7
      ? t('scene.plantStage3')
      : sceneData.autoProdLv >= 4
        ? t('scene.plantStage2')
        : sceneData.autoProdLv >= 1
          ? t('scene.plantStage1')
          : t('scene.plantStage0');

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/95 shadow-lg shadow-black/35">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-lime-400 animate-pulse" />
          <h2 className="text-xs font-bold tracking-wide text-slate-200">
            {t('scene.title')}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-cyan-200">
            🏭 {plantStageText}
          </span>
          <span className="rounded-md border border-teal-500/30 bg-teal-500/10 px-2 py-0.5 text-teal-200">
            🌊 {oceanStageText}
          </span>
          <span className="rounded-md border border-lime-400/30 bg-lime-400/10 px-2 py-0.5 text-lime-200">
            🧬 {heroStageText}
          </span>
        </div>
      </div>

      <div ref={containerRef} className="relative w-full bg-slate-950">
        <canvas ref={canvasRef} className="block w-full" />
      </div>
    </section>
  );
}
