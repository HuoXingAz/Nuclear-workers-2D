import { useState } from 'react';
import { setLocale, t, useLocale } from './i18n';
import TopBar from './components/TopBar';
import PlantScene from './components/PlantScene';
import CrisisBanner from './components/CrisisBanner';
import RandomEventCard from './components/RandomEventCard';
import TankPanel from './components/TankPanel';
import StatusMeters from './components/StatusMeters';
import ActionPanel from './components/ActionPanel';
import UpgradeShop from './components/UpgradeShop';
import EventLog from './components/EventLog';
import EndingModal from './components/EndingModal';
import FloatingTexts from './components/FloatingTexts';
import { useGameEngine } from './hooks/useGameEngine';

export default function App() {
  const locale = useLocale();
  const [adminMode, setAdminMode] = useState(false);
  const [adminForceUpgrade, setAdminForceUpgrade] = useState(false);

  const {
    gameState,
    derived,
    isStarted,
    hasSavedProgress,
    logs,
    cooldowns,
    nowMs,
    lastOverflowFlashAt,
    overflowCooldownUntil,
    activeEndingId,
    activeRandomEvent,
    floatingTexts,
    isMuted,
    toggleMute,
    startGame,
    pauseGame,
    handleManualReact,
    handleDispose,
    triggerBowPress,
    triggerRepShield,
    triggerRepSubsidy,
    bailoutShutdownWithMoney,
    bailoutShutdownWithRep,
    buyFinalForm,
    dismissEnding,
    chooseRandomEventOption,
    dismissRandomEvent,
    setDumpAutoMode,
    toggleCleanAuto,
    toggleDrinkAuto,
    buyUpgrade,
    adminGrant,
    adminTriggerRandomEvent,
    adminTriggerCrisis,
    adminPreviewEnding,
    resetGame,
  } = useGameEngine();

  const handleToggleAdminMode = () => {
    setAdminMode((prev) => {
      if (prev) setAdminForceUpgrade(false);
      return !prev;
    });
  };

  return (
    <div
      className={`min-h-screen bg-slate-950 px-4 py-6 text-slate-100 transition-colors duration-700 ${
        derived.clock.isDay
          ? 'bg-[radial-gradient(circle_at_top,_rgba(250,204,21,0.09),_transparent_48%)]'
          : 'bg-[radial-gradient(circle_at_top,_rgba(99,102,241,0.14),_transparent_48%)]'
      }`}
    >
      <main className="mx-auto flex max-w-5xl flex-col gap-5">
        <TopBar
          money={gameState.money}
          autoIncomePerSec={derived.estimatedAutoIncomePerSec}
          totalDisposed={gameState.totalDisposed}
          clock={derived.clock}
          elapsedRealSec={gameState.elapsedRealSec}
          isStarted={isStarted}
          hasSavedProgress={hasSavedProgress}
          isMuted={isMuted}
          locale={locale}
          adminMode={adminMode}
          adminForceUpgrade={adminForceUpgrade}
          onStartGame={startGame}
          onPauseGame={pauseGame}
          onToggleMute={toggleMute}
          onChangeLocale={setLocale}
          onToggleAdminMode={handleToggleAdminMode}
          onToggleForceUpgrade={() => setAdminForceUpgrade((prev) => !prev)}
          onAdminGrant={adminGrant}
          onAdminTriggerRandomEvent={adminTriggerRandomEvent}
          onAdminTriggerCrisis={adminTriggerCrisis}
          onAdminPreviewEnding={adminPreviewEnding}
          onReset={resetGame}
        />

        <PlantScene
          gameState={gameState}
          derived={derived}
          isStarted={isStarted}
        />

        <CrisisBanner
          gameState={gameState}
          derived={derived}
          onBailoutMoney={bailoutShutdownWithMoney}
          onBailoutRep={bailoutShutdownWithRep}
          onBuyFinalForm={buyFinalForm}
        />

        <TankPanel
          wastewater={gameState.wastewater}
          derived={derived}
          isStarted={isStarted}
          hasSavedProgress={hasSavedProgress}
          overflowCount={gameState.overflowCount}
          shutdownRemainingSec={gameState.shutdownRemainingSec}
          lastOverflowFlashAt={lastOverflowFlashAt}
          overflowCooldownUntil={overflowCooldownUntil}
          cooldowns={cooldowns}
          nowMs={nowMs}
          onStartGame={startGame}
          onManualReact={handleManualReact}
        />

        <ActionPanel
          wastewater={gameState.wastewater}
          derived={derived}
          dumpAutoMode={gameState.dumpAutoMode}
          shutdownRemainingSec={gameState.shutdownRemainingSec}
          isStarted={isStarted}
          cooldowns={cooldowns}
          nowMs={nowMs}
          onDispose={handleDispose}
          onSetDumpAutoMode={setDumpAutoMode}
          onToggleCleanAuto={toggleCleanAuto}
          onToggleDrinkAuto={toggleDrinkAuto}
        />

        <RandomEventCard
          eventCard={activeRandomEvent}
          gameState={gameState}
          onChoose={chooseRandomEventOption}
          onDismiss={dismissRandomEvent}
        />

        <StatusMeters
          gameState={gameState}
          derived={derived}
          isStarted={isStarted}
          cooldowns={cooldowns}
          nowMs={nowMs}
          onBowPress={triggerBowPress}
          onRepShield={triggerRepShield}
          onRepSubsidy={triggerRepSubsidy}
        />

        <UpgradeShop
          gameState={gameState}
          derived={derived}
          forceUpgrade={adminMode && adminForceUpgrade}
          onBuyUpgrade={buyUpgrade}
        />

        <EventLog logs={logs} />

        <footer className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-slate-800/90 bg-slate-900/70 px-5 py-3.5 text-xs text-slate-400 sm:flex-row">
          <span>{t('app.feedbackTitle')}</span>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="https://github.com/HuoXingAz/Nuclear-workers-2D"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-1.5 font-semibold text-slate-300 transition hover:border-slate-500 hover:text-white"
            >
              ⭐ {t('app.repoLinkLabel')}
            </a>
            <a
              href="https://github.com/HuoXingAz/Nuclear-workers-2D/issues"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl border border-lime-400/50 bg-lime-400/15 px-3.5 py-1.5 font-bold text-lime-200 transition hover:border-lime-300 hover:bg-lime-400/25 active:scale-95"
            >
              {t('app.feedbackBtn')}
            </a>
          </div>
        </footer>
      </main>

      <EndingModal
        endingId={activeEndingId}
        gameState={gameState}
        derived={derived}
        onReplay={resetGame}
        onContinue={dismissEnding}
      />

      <FloatingTexts items={floatingTexts} />
    </div>
  );
}
