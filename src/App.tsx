import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Compass,
  Gift,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { SantaCrest } from './components/SantaCrest';
import { TouchControls } from './components/TouchControls';
import { gameAudio } from './game/audio';
import { LevelMapCanvas } from './game/LevelMapCanvas';
import { getLevelById, getLevels } from './game/levels';
import { StoryCanvas } from './game/StoryCanvas';
import { formatTime, loadSaveData, persistSaveData } from './game/storage';
import { Delivery3D } from './game3d/Delivery3D';
import { Driving3D, type CameraMode } from './game3d/Driving3D';
import { MenuBackdrop3D } from './game3d/MenuBackdrop3D';
import type {
  DrivingInput,
  GameScreen,
  GameSettings,
  HudSnapshot,
  LevelResult,
  SaveData,
} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  speedKmh: 0,
  progress: 0,
  stageIndex: 0,
  stageName: '',
  boostEnergy: 1,
  isBoosting: false,
  starsCollected: 0,
  totalStars: 12,
  elapsedSeconds: 0,
  surface: 'snow',
  distanceLeftMeters: 500,
};

function createEmptyInput(): DrivingInput {
  return {
    forward: false,
    reverse: false,
    left: false,
    right: false,
    brake: false,
    boost: false,
    horn: false,
    steer: 0,
    boostBurstUntil: 0,
  };
}

export default function App() {
  const levels = useMemo(() => getLevels(), []);
  const [saveData, setSaveData] = useState<SaveData>(() => loadSaveData());
  const [screen, setScreen] = useState<GameScreen>('MENU');
  const [activeLevelId, setActiveLevelId] = useState<number>(1);
  const [restartKey, setRestartKey] = useState<number>(0);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [stageBanner, setStageBanner] = useState<{ key: number; index: number; name: string } | null>(
    null
  );
  const [lastResult, setLastResult] = useState<LevelResult | null>(null);
  const [settingsReturnScreen, setSettingsReturnScreen] = useState<GameScreen>('MENU');
  const [cameraMode, setCameraMode] = useState<CameraMode>('chase');

  const inputRef = useRef<DrivingInput>(createEmptyInput());
  const activeLevel = useMemo(() => getLevelById(activeLevelId), [activeLevelId]);

  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(false);

  useEffect(() => {
    const detect = () => {
      const hasTouch =
        'ontouchstart' in window ||
        navigator.maxTouchPoints > 0 ||
        window.matchMedia('(pointer: coarse)').matches ||
        window.innerWidth < 1024;
      setIsTouchDevice(hasTouch);
    };
    detect();
    window.addEventListener('resize', detect);
    return () => window.removeEventListener('resize', detect);
  }, []);

  // Sync audio configuration whenever settings change
  useEffect(() => {
    gameAudio.configure(saveData.settings.soundEnabled, saveData.settings.musicEnabled);
    persistSaveData(saveData);
  }, [saveData]);

  // Global audio unlock on first pointer or key interaction
  useEffect(() => {
    const unlock = () => gameAudio.unlock();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // Desktop keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'Space'
      ) {
        if (screen === 'PLAYING') e.preventDefault();
      }

      if (code === 'Escape' || code === 'KeyP') {
        if (screen === 'PLAYING') {
          gameAudio.playClick();
          inputRef.current = createEmptyInput();
          setScreen('PAUSED');
        } else if (screen === 'PAUSED') {
          gameAudio.playClick();
          setScreen('PLAYING');
        }
        return;
      }

      if (screen !== 'PLAYING') return;
      if (code === 'ArrowUp' || code === 'KeyW') inputRef.current.forward = true;
      if (code === 'ArrowDown' || code === 'KeyS') inputRef.current.reverse = true;
      if (code === 'ArrowLeft' || code === 'KeyA') inputRef.current.left = true;
      if (code === 'ArrowRight' || code === 'KeyD') inputRef.current.right = true;
      if (code === 'Space') inputRef.current.brake = true;
      if (code === 'ShiftLeft' || code === 'ShiftRight') inputRef.current.boost = true;
      if (code === 'KeyH') inputRef.current.horn = true;
      if (code === 'KeyC') {
        gameAudio.playClick();
        setCameraMode((prev) => (prev === 'chase' ? 'close' : prev === 'close' ? 'overhead' : 'chase'));
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      if (code === 'ArrowUp' || code === 'KeyW') inputRef.current.forward = false;
      if (code === 'ArrowDown' || code === 'KeyS') inputRef.current.reverse = false;
      if (code === 'ArrowLeft' || code === 'KeyA') inputRef.current.left = false;
      if (code === 'ArrowRight' || code === 'KeyD') inputRef.current.right = false;
      if (code === 'Space') inputRef.current.brake = false;
      if (code === 'ShiftLeft' || code === 'ShiftRight') inputRef.current.boost = false;
      if (code === 'KeyH') inputRef.current.horn = false;
    };

    const clearOnBlur = () => {
      inputRef.current = createEmptyInput();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearOnBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearOnBlur);
    };
  }, [screen]);

  const updateSettings = (patch: Partial<GameSettings>) => {
    gameAudio.playClick();
    setSaveData((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const toggleSound = () => {
    updateSettings({ soundEnabled: !saveData.settings.soundEnabled });
  };

  const startLevelFlow = (levelId: number) => {
    gameAudio.playClick();
    inputRef.current = createEmptyInput();
    setActiveLevelId(levelId);
    setHud({ ...INITIAL_HUD, stageName: getLevelById(levelId).stages[0].name });
    setScreen('STORY_INTRO');
  };

  const startDriving = () => {
    gameAudio.playClick();
    inputRef.current = createEmptyInput();
    setRestartKey((k) => k + 1);
    setHud({ ...INITIAL_HUD, stageName: activeLevel.stages[0].name });
    setScreen('PLAYING');
  };

  const handleRestartLevel = () => {
    gameAudio.playClick();
    inputRef.current = createEmptyInput();
    setRestartKey((k) => k + 1);
    setHud({ ...INITIAL_HUD, stageName: activeLevel.stages[0].name });
    setScreen('PLAYING');
  };

  const handleStageChange = useCallback((stageIndex: number, stageName: string) => {
    setStageBanner({ key: Date.now() + stageIndex, index: stageIndex, name: stageName });
  }, []);

  const handleReachedDestination = useCallback(
    (result: LevelResult) => {
      inputRef.current = createEmptyInput();
      setLastResult(result);
      setSaveData((prev) => {
        const nextUnlocked = Math.max(prev.unlockedLevel, Math.min(3, result.levelId + 1));
        const prevBestTime = prev.bestTimes[result.levelId];
        const prevBestStars = prev.bestStars[result.levelId] ?? 0;
        return {
          ...prev,
          unlockedLevel: nextUnlocked,
          bestTimes: {
            ...prev.bestTimes,
            [result.levelId]:
              prevBestTime === undefined
                ? result.elapsedSeconds
                : Math.min(prevBestTime, result.elapsedSeconds),
          },
          bestStars: {
            ...prev.bestStars,
            [result.levelId]: Math.max(prevBestStars, result.starsCollected),
          },
        };
      });
      setScreen('GIFT_DELIVERY');
    },
    []
  );

  const handleDeliveryDone = useCallback(() => {
    setScreen('LEVEL_COMPLETE');
  }, []);

  const openSettings = (from: GameScreen) => {
    gameAudio.playClick();
    setSettingsReturnScreen(from);
    setScreen('SETTINGS');
  };

  const showTouchUi =
    saveData.settings.showTouchControls === 'always' ||
    (saveData.settings.showTouchControls === 'auto' && isTouchDevice);

  const isMenuFamily = screen === 'MENU' || screen === 'LEVEL_SELECT' || screen === 'SETTINGS';
  const isDrivingFamily = screen === 'PLAYING' || screen === 'PAUSED';

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#0b172c] text-slate-100">
      {/* Live real-time 3D winter showcase behind Main Menu / Level Select / Settings */}
      {isMenuFamily && <MenuBackdrop3D snowIntensity={saveData.settings.snowIntensity} />}

      {/* === MAIN MENU === */}
      {screen === 'MENU' && (
        <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-5 py-8 animate-panel-in">
          <div className="w-full max-w-md text-center">
            <div className="mb-4">
              <SantaCrest size={124} />
            </div>

            <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-wide text-amber-200 drop-shadow-[0_4px_16px_rgba(0,0,0,0.6)] text-balance">
              Santa Clock
            </h1>
            <p className="font-display text-sm sm:text-base font-semibold tracking-[0.22em] text-sky-200/90 mt-1 mb-7">
              RAJA SAAB EDITION
            </p>

            <div className="flex flex-col gap-3 max-w-xs mx-auto">
              <button
                type="button"
                onClick={() => startLevelFlow(1)}
                className="flex items-center justify-center gap-2.5 w-full py-3.5 px-6 text-base font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl shadow-[0_8px_24px_rgba(232,184,75,0.3)] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Play className="h-5 w-5 fill-current" />
                Start Game
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playClick();
                  setScreen('LEVEL_SELECT');
                }}
                className="flex items-center justify-center gap-2.5 w-full py-3 px-6 text-sm font-semibold text-amber-100 bg-[#122440]/92 hover:bg-[#1a3359] border border-amber-300/35 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                <Compass className="h-4 w-4 text-amber-300" />
                Select Level
              </button>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => openSettings('MENU')}
                  className="flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold text-slate-100 bg-[#122440]/90 hover:bg-[#1a3359] border border-slate-200/20 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Settings className="h-4 w-4 text-slate-300" />
                  Settings
                </button>

                <button
                  type="button"
                  onClick={toggleSound}
                  className="flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold text-slate-100 bg-[#122440]/90 hover:bg-[#1a3359] border border-slate-200/20 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                >
                  {saveData.settings.soundEnabled ? (
                    <Volume2 className="h-4 w-4 text-amber-300" />
                  ) : (
                    <VolumeX className="h-4 w-4 text-rose-300" />
                  )}
                  {saveData.settings.soundEnabled ? 'Sound On' : 'Sound Off'}
                </button>
              </div>
            </div>

            <p className="mt-7 text-xs text-slate-300/80">
              Snow Mountains · Frozen Waterfall · Mountain Bridge · Pinewood Forest
            </p>
          </div>
        </div>
      )}

      {/* === LEVEL SELECT === */}
      {screen === 'LEVEL_SELECT' && (
        <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-4 py-6 sm:px-8 animate-panel-in overflow-y-auto">
          <div className="w-full max-w-4xl">
            <div className="flex items-center justify-between gap-4 mb-6">
              <button
                type="button"
                onClick={() => {
                  gameAudio.playClick();
                  setScreen('MENU');
                }}
                className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-amber-100 bg-[#122440]/92 hover:bg-[#1a3359] border border-amber-300/30 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-amber-200 tracking-wide text-center">
                Select Adventure
              </h2>
              <button
                type="button"
                onClick={toggleSound}
                aria-label={saveData.settings.soundEnabled ? 'Mute sound' : 'Enable sound'}
                className="p-2.5 text-amber-100 bg-[#122440]/92 hover:bg-[#1a3359] border border-slate-200/20 rounded-lg cursor-pointer shrink-0"
              >
                {saveData.settings.soundEnabled ? (
                  <Volume2 className="h-4 w-4 text-amber-300" />
                ) : (
                  <VolumeX className="h-4 w-4 text-rose-300" />
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
              {levels.map((lvl) => {
                const unlocked = lvl.id <= saveData.unlockedLevel;
                const bestStars = saveData.bestStars[lvl.id];
                const bestTime = saveData.bestTimes[lvl.id];
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => unlocked && startLevelFlow(lvl.id)}
                    className={`group flex flex-col justify-between text-left p-5 rounded-2xl border transition-all ${
                      unlocked
                        ? 'bg-[#11223d]/92 border-amber-300/35 hover:border-amber-300 hover:bg-[#162d50] cursor-pointer'
                        : 'bg-[#0e1b30]/82 border-slate-600/35 opacity-75 cursor-not-allowed'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs text-amber-300/90 mb-2">
                        <span>Level {lvl.id} · {lvl.difficultyLabel}</span>
                        {!unlocked && <Lock className="h-3.5 w-3.5 text-slate-400" />}
                      </div>

                      <h3 className="font-display text-lg font-bold text-slate-50 mb-1.5">
                        {lvl.title}
                      </h3>

                      <p className="text-xs text-slate-300 leading-relaxed mb-4">
                        {lvl.subtitle}
                      </p>

                      <div className="flex items-center gap-2 text-xs text-sky-200 mb-4">
                        <Gift className="h-4 w-4 text-amber-300 shrink-0" />
                        <span>{lvl.giftName}</span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-200/10 flex items-center justify-between text-xs">
                      {unlocked ? (
                        <>
                          <span className="text-slate-300 tabular-nums">
                            {bestTime !== undefined ? `Best ${formatTime(bestTime)}` : 'Ready to drive'}
                          </span>
                          <span className="flex items-center gap-1 text-amber-300 font-semibold tabular-nums">
                            <Star className="h-3.5 w-3.5 fill-amber-300" />
                            {bestStars !== undefined ? `${bestStars}/12` : 'Play'}
                          </span>
                        </>
                      ) : (
                        <span className="text-slate-400">Complete Level {lvl.id - 1} to unlock</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* === SETTINGS === */}
      {screen === 'SETTINGS' && (
        <div className="relative z-10 flex h-full w-full items-center justify-center px-4 py-6 animate-panel-in">
          <div className="w-full max-w-md bg-[#11223d]/95 border border-amber-300/35 rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-display text-2xl font-bold text-amber-200">Settings</h2>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playClick();
                  setScreen(settingsReturnScreen);
                }}
                className="px-4 py-2 text-xs font-semibold text-slate-100 bg-slate-800/80 hover:bg-slate-700/80 rounded-lg cursor-pointer whitespace-nowrap"
              >
                Done
              </button>
            </div>

            <div className="space-y-5">
              {/* Sound Effects */}
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-100">Sound Effects</p>
                  <p className="text-xs text-slate-400">Engine, horn, snow breeze & chimes</p>
                </div>
                <button
                  type="button"
                  onClick={() => updateSettings({ soundEnabled: !saveData.settings.soundEnabled })}
                  className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    saveData.settings.soundEnabled
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-800 text-slate-300 border border-slate-600/50'
                  }`}
                >
                  {saveData.settings.soundEnabled ? 'On' : 'Off'}
                </button>
              </div>

              {/* Background Music */}
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-100">Christmas Music</p>
                  <p className="text-xs text-slate-400">Gentle royal winter melody loop</p>
                </div>
                <button
                  type="button"
                  onClick={() => updateSettings({ musicEnabled: !saveData.settings.musicEnabled })}
                  className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    saveData.settings.musicEnabled
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-800 text-slate-300 border border-slate-600/50'
                  }`}
                >
                  {saveData.settings.musicEnabled ? 'On' : 'Off'}
                </button>
              </div>

              {/* Snowfall Intensity */}
              <div>
                <p className="text-sm font-semibold text-slate-100 mb-2">Snowfall Intensity</p>
                <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-950/50 rounded-xl border border-slate-200/10">
                  {(['light', 'medium', 'heavy'] as const).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => updateSettings({ snowIntensity: opt })}
                      className={`py-2 text-xs font-semibold rounded-lg capitalize transition-colors cursor-pointer ${
                        saveData.settings.snowIntensity === opt
                          ? 'bg-amber-400 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Touch Controls Visibility */}
              <div>
                <p className="text-sm font-semibold text-slate-100 mb-2">On-Screen Driving Controls</p>
                <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-950/50 rounded-xl border border-slate-200/10">
                  {(['auto', 'always', 'hidden'] as const).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => updateSettings({ showTouchControls: opt })}
                      className={`py-2 text-xs font-semibold rounded-lg capitalize transition-colors cursor-pointer ${
                        saveData.settings.showTouchControls === opt
                          ? 'bg-amber-400 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-slate-400 mt-2">
                  Keyboard: W/A/S/D or Arrows to drive · Space brake · Shift boost · H horn · P pause
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* === STORY INTRODUCTION === */}
      {screen === 'STORY_INTRO' && (
        <StoryCanvas
          level={activeLevel}
          snowIntensity={saveData.settings.snowIntensity}
          onComplete={() => setScreen('LEVEL_MAP')}
        />
      )}

      {/* === PRE-LEVEL INTERACTIVE MAP === */}
      {screen === 'LEVEL_MAP' && (
        <div className="relative h-full w-full flex flex-col bg-[#0b172c] px-4 py-4 sm:px-6 sm:py-5 animate-panel-in">
          <div className="flex items-center justify-between gap-4 mb-3">
            <button
              type="button"
              onClick={() => {
                gameAudio.playClick();
                setScreen('LEVEL_SELECT');
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-amber-100 bg-[#122440] hover:bg-[#1a3359] border border-amber-300/30 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="h-4 w-4" />
              Levels
            </button>
            <div className="text-center min-w-0">
              <p className="text-[11px] sm:text-xs text-amber-300/90 font-semibold">
                Level {activeLevel.id} Route Map
              </p>
              <h2 className="font-display text-lg sm:text-2xl font-bold text-slate-50 truncate">
                {activeLevel.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={toggleSound}
              aria-label="Toggle sound"
              className="p-2.5 text-amber-100 bg-[#122440] hover:bg-[#1a3359] border border-slate-200/20 rounded-lg cursor-pointer shrink-0"
            >
              {saveData.settings.soundEnabled ? (
                <Volume2 className="h-4 w-4 text-amber-300" />
              ) : (
                <VolumeX className="h-4 w-4 text-rose-300" />
              )}
            </button>
          </div>

          <div className="flex-1 min-h-0 w-full max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-4 items-stretch">
            <div className="min-h-[260px] h-full">
              <LevelMapCanvas level={activeLevel} />
            </div>

            <div className="flex flex-col justify-between bg-[#11223d]/90 border border-amber-300/30 rounded-2xl p-5">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-300 mb-3">
                  <Gift className="h-4 w-4" />
                  <span>Mission: {activeLevel.giftName}</span>
                </div>

                <div className="space-y-3 mb-5">
                  {activeLevel.stages.map((st) => (
                    <div key={st.index} className="pb-2.5 border-b border-slate-200/10 last:border-0">
                      <p className="text-sm font-semibold text-slate-100">
                        {st.index + 1}. {st.name}
                      </p>
                      <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                        {st.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={startDriving}
                  className="flex items-center justify-center gap-2 w-full py-3.5 px-5 text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Start Drive
                </button>
                <p className="text-[11px] text-center text-slate-400">
                  Reach {activeLevel.boyName}&apos;s House at the north plaza
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* === ACTIVE 3D DRIVING GAMEPLAY + PAUSE === */}
      {isDrivingFamily && (
        <div className="relative h-full w-full overflow-hidden">
          <Driving3D
            level={activeLevel}
            paused={screen === 'PAUSED'}
            restartKey={restartKey}
            snowIntensity={saveData.settings.snowIntensity}
            cameraMode={cameraMode}
            inputRef={inputRef}
            onHudUpdate={setHud}
            onStageChange={handleStageChange}
            onReachedDestination={handleReachedDestination}
          />

          {/* Compact Top Gameplay HUD */}
          <div className="fixed top-0 inset-x-0 z-20 flex items-center justify-between gap-2 px-3 py-2.5 sm:px-5 sm:py-3 bg-gradient-to-b from-[#081529]/88 via-[#081529]/50 to-transparent pointer-events-none">
            <div className="flex flex-col min-w-0 pointer-events-auto">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-amber-200 whitespace-nowrap">
                <span>Level {activeLevel.id}</span>
                <span className="text-slate-400" aria-hidden="true">·</span>
                <span className="truncate text-slate-100">{hud.stageName || activeLevel.stages[0].name}</span>
              </div>

              {/* Stage Progress Bar */}
              <div className="flex items-center gap-2.5 mt-1">
                <div className="w-28 sm:w-44 h-2 bg-slate-900/90 rounded-full overflow-hidden border border-amber-300/35">
                  <div
                    className="h-full bg-gradient-to-r from-sky-300 via-amber-300 to-amber-400 transition-[width] duration-150"
                    style={{ width: `${Math.round(hud.progress * 100)}%` }}
                  />
                </div>
                <span className="text-[11px] font-semibold text-slate-200 tabular-nums whitespace-nowrap">
                  {hud.distanceLeftMeters}m
                </span>
                <span className="hidden sm:inline text-slate-500" aria-hidden="true">·</span>
                <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300 tabular-nums">
                  <Star className="h-3 w-3 fill-amber-300" />
                  {hud.starsCollected}/{hud.totalStars}
                </span>
                <span className="hidden md:inline text-slate-500" aria-hidden="true">·</span>
                <span className="hidden md:inline text-[11px] text-slate-200 tabular-nums">
                  {hud.speedKmh} km/h
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto shrink-0">
              <button
                type="button"
                aria-label="Switch 3D camera view"
                onClick={() => {
                  gameAudio.playClick();
                  setCameraMode((prev) =>
                    prev === 'chase' ? 'close' : prev === 'close' ? 'overhead' : 'chase'
                  );
                }}
                className="flex items-center justify-center gap-1 h-9 px-2.5 sm:h-10 sm:px-3 text-xs font-semibold text-sky-100 bg-[#122440]/92 hover:bg-[#1a3359] border border-sky-300/30 rounded-lg cursor-pointer capitalize whitespace-nowrap"
              >
                <Camera className="h-4 w-4 text-sky-300" />
                <span className="hidden sm:inline">{cameraMode}</span>
              </button>
              <button
                type="button"
                aria-label="Restart level"
                onClick={handleRestartLevel}
                className="flex items-center justify-center h-9 w-9 sm:h-10 sm:w-10 text-slate-100 bg-[#122440]/92 hover:bg-[#1a3359] border border-slate-200/25 rounded-lg cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Toggle sound"
                onClick={toggleSound}
                className="flex items-center justify-center h-9 w-9 sm:h-10 sm:w-10 text-amber-100 bg-[#122440]/92 hover:bg-[#1a3359] border border-slate-200/25 rounded-lg cursor-pointer"
              >
                {saveData.settings.soundEnabled ? (
                  <Volume2 className="h-4 w-4 text-amber-300" />
                ) : (
                  <VolumeX className="h-4 w-4 text-rose-300" />
                )}
              </button>
              <button
                type="button"
                aria-label="Pause game"
                onClick={() => {
                  gameAudio.playClick();
                  inputRef.current = createEmptyInput();
                  setScreen('PAUSED');
                }}
                className="flex items-center justify-center gap-1.5 h-9 px-3 sm:h-10 sm:px-3.5 text-xs font-semibold text-amber-100 bg-[#122440]/92 hover:bg-[#1a3359] border border-amber-300/35 rounded-lg cursor-pointer whitespace-nowrap"
              >
                <Pause className="h-4 w-4" />
                <span className="hidden sm:inline">Pause</span>
              </button>
            </div>
          </div>

          {/* Non-blocking Stage Announcement Banner */}
          {stageBanner && (
            <div
              key={stageBanner.key}
              className="fixed top-16 sm:top-18 left-1/2 z-20 pointer-events-none animate-stage-banner"
            >
              <div className="bg-[#0e1f3a]/92 border border-amber-300/45 rounded-xl px-5 py-2 text-center shadow-xl">
                <p className="text-[10px] font-semibold tracking-wider text-amber-300">
                  Stage {stageBanner.index + 1} of {activeLevel.stages.length}
                </p>
                <p className="font-display text-base sm:text-lg font-bold text-slate-50 whitespace-nowrap">
                  {stageBanner.name}
                </p>
              </div>
            </div>
          )}

          {/* Subtle Desktop Keyboard Hint when touch controls hidden */}
          {!showTouchUi && screen === 'PLAYING' && (
            <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 pointer-events-none text-xs text-slate-200/90 bg-[#0b1930]/85 px-4 py-1.5 rounded-lg whitespace-nowrap border border-amber-300/20">
              W/A/S/D or Arrows: Drive · Space: Brake · Shift: Boost · H: Horn · C: Camera
            </div>
          )}

          {/* Responsive Multi-Touch Driving Controls */}
          {showTouchUi && screen === 'PLAYING' && (
            <TouchControls
              inputRef={inputRef}
              boostEnergy={hud.boostEnergy}
              isBoosting={hud.isBoosting}
            />
          )}

          {/* Pause Overlay */}
          {screen === 'PAUSED' && (
            <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#06101f]/70 backdrop-blur-sm px-4 animate-panel-in">
              <div className="w-full max-w-sm bg-[#11223d]/95 border border-amber-300/40 rounded-2xl p-6 text-center shadow-2xl">
                <h2 className="font-display text-2xl font-bold text-amber-200 mb-1">Paused</h2>
                <p className="text-xs text-slate-300 mb-5">
                  Level {activeLevel.id} · {activeLevel.title}
                </p>

                <div className="flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playClick();
                      setScreen('PLAYING');
                    }}
                    className="w-full py-3 px-4 text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl cursor-pointer"
                  >
                    Resume Drive
                  </button>
                  <button
                    type="button"
                    onClick={handleRestartLevel}
                    className="w-full py-3 px-4 text-sm font-semibold text-slate-100 bg-slate-800/85 hover:bg-slate-700/85 border border-slate-600/40 rounded-xl cursor-pointer"
                  >
                    Restart Level
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playClick();
                      setScreen('LEVEL_MAP');
                    }}
                    className="w-full py-3 px-4 text-sm font-semibold text-amber-100 bg-slate-800/65 hover:bg-slate-700/75 border border-amber-300/25 rounded-xl cursor-pointer"
                  >
                    View Route Map
                  </button>
                  <button
                    type="button"
                    onClick={() => openSettings('PAUSED')}
                    className="w-full py-3 px-4 text-sm font-semibold text-slate-200 bg-slate-800/55 hover:bg-slate-700/70 rounded-xl cursor-pointer"
                  >
                    Settings
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playClick();
                      setScreen('MENU');
                    }}
                    className="w-full py-2.5 px-4 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
                  >
                    Main Menu
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* === 3D GIFT DELIVERY ANIMATION === */}
      {screen === 'GIFT_DELIVERY' && (
        <Delivery3D
          level={activeLevel}
          snowIntensity={saveData.settings.snowIntensity}
          onAnimationDone={handleDeliveryDone}
        />
      )}

      {/* === LEVEL COMPLETED SCREEN === */}
      {screen === 'LEVEL_COMPLETE' && (
        <div className="relative h-full w-full flex items-center justify-center overflow-hidden">
          <MenuBackdrop3D snowIntensity={saveData.settings.snowIntensity} />

          <div className="relative z-10 w-[92%] max-w-md bg-[#11223d]/95 border border-amber-300/45 rounded-2xl p-6 sm:p-7 text-center shadow-2xl animate-panel-in">
            <div className="mb-3">
              <SantaCrest size={92} />
            </div>

            <p className="text-xs font-semibold tracking-wider text-amber-300 mb-1">
              LEVEL {activeLevel.id}
            </p>
            <h2 className="font-display text-3xl font-extrabold text-amber-200 tracking-wide mb-2">
              LEVEL COMPLETED
            </h2>
            <p className="text-sm text-slate-200 mb-5">
              Santa Clock delivered the{' '}
              <span className="text-amber-300 font-semibold">{activeLevel.giftName}</span> to{' '}
              {activeLevel.boyName}&apos;s happy home!
            </p>

            {lastResult && (
              <div className="grid grid-cols-3 gap-2 py-3 px-2 mb-6 bg-slate-950/45 rounded-xl border border-slate-200/10 text-center">
                <div>
                  <p className="text-[11px] text-slate-400">Time</p>
                  <p className="text-sm font-bold text-slate-50 tabular-nums mt-0.5">
                    {formatTime(lastResult.elapsedSeconds)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-400">Clock Stars</p>
                  <p className="text-sm font-bold text-amber-300 tabular-nums mt-0.5">
                    {lastResult.starsCollected}/{lastResult.totalStars}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-400">Bumps</p>
                  <p className="text-sm font-bold text-sky-200 tabular-nums mt-0.5">
                    {lastResult.bumps}
                  </p>
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2.5">
              {activeLevel.id < levels.length ? (
                <button
                  type="button"
                  onClick={() => startLevelFlow(activeLevel.id + 1)}
                  className="w-full py-3.5 px-5 text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition-colors cursor-pointer"
                >
                  Next Level
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => startLevelFlow(1)}
                  className="w-full py-3.5 px-5 text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition-colors cursor-pointer"
                >
                  Play Again from Level 1
                </button>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleRestartLevel}
                  className="py-3 px-4 text-xs font-semibold text-slate-100 bg-slate-800/80 hover:bg-slate-700/80 border border-slate-600/40 rounded-xl cursor-pointer"
                >
                  Replay Level
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playClick();
                    setScreen('LEVEL_SELECT');
                  }}
                  className="py-3 px-4 text-xs font-semibold text-amber-100 bg-slate-800/80 hover:bg-slate-700/80 border border-amber-300/30 rounded-xl cursor-pointer"
                >
                  Select Level
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
