import { useCallback, useEffect, useState } from 'react';
import { applyFreshCollection, applyRottenTap, createNewSession } from './game/rules';
import type { AppScreen, FreshId, GameMode, GameSession } from './game/types';
import { ghostAudio } from './utils/audio';
import { CameraHunt } from './components/CameraHunt';
import { CinematicOpening } from './components/CinematicOpening';
import { DarkRoomExperience } from './components/DarkRoomExperience';
import { EntranceScreen } from './components/EntranceScreen';
import { GrandFinale } from './components/GrandFinale';
import { LandingScreen } from './components/LandingScreen';

function readInitialRoute(): {
  screen: AppScreen;
  directCamera: boolean;
  autostart: boolean;
} {
  if (typeof window === 'undefined') {
    return { screen: 'landing', directCamera: false, autostart: false };
  }
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(window.location.search);
  const modeParam = params.get('mode');
  const autostart = params.get('autostart') === '1';

  if (path === '/entrance') {
    return { screen: 'entrance', directCamera: false, autostart: false };
  }
  if (autostart) {
    return { screen: 'darkroom', directCamera: false, autostart: true };
  }
  if (modeParam === 'camera') {
    return { screen: 'landing', directCamera: true, autostart: false };
  }
  return { screen: 'landing', directCamera: false, autostart: false };
}

export default function App() {
  const initial = readInitialRoute();

  const [screen, setScreen] = useState<AppScreen>(initial.screen);
  const [directCamera, setDirectCamera] = useState<boolean>(initial.directCamera);
  const [nickname, setNickname] = useState<string>('');
  const [muted, setMuted] = useState<boolean>(false);
  const [pendingMode, setPendingMode] = useState<GameMode>('camera');
  const [session, setSession] = useState<GameSession>(() =>
    createNewSession('', initial.autostart ? 'darkroom' : 'camera')
  );
  const [motionGranted, setMotionGranted] = useState<boolean>(false);

  // Sync body dataset state for accessibility & automated verification
  useEffect(() => {
    const bodyState =
      screen === 'landing' || screen === 'entrance'
        ? 'title'
        : screen === 'finale'
          ? 'gameover'
          : 'playing';
    document.body.dataset.state = bodyState;
  }, [screen]);

  // Listen to browser back/forward navigation
  useEffect(() => {
    const onPopState = () => {
      const route = readInitialRoute();
      setScreen(route.screen);
      setDirectCamera(route.directCamera);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = (path: string, nextScreen: AppScreen) => {
    try {
      window.history.pushState({}, '', path);
    } catch {
      // Ignore history API restrictions in embedded frames
    }
    setScreen(nextScreen);
  };

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      ghostAudio.setMuted(next);
      return next;
    });
  }, []);

  const handleStartMode = useCallback(
    async (mode: GameMode) => {
      // Unlock Web Audio + SpeechSynthesis synchronously inside the tap gesture (iOS Safari requirement)
      ghostAudio.unlock();
      ghostAudio.playOpeningWhisper();

      // Request iOS gyroscope permission directly inside the Camera Hunt tap gesture
      if (mode === 'camera' && typeof window !== 'undefined' && 'DeviceOrientationEvent' in window) {
        const DOE = DeviceOrientationEvent as unknown as {
          requestPermission?: () => Promise<'granted' | 'denied'>;
        };
        if (typeof DOE.requestPermission === 'function') {
          try {
            const res = await DOE.requestPermission();
            setMotionGranted(res === 'granted');
          } catch {
            setMotionGranted(false);
          }
        } else {
          setMotionGranted(true);
        }
      }

      setPendingMode(mode);
      setSession(createNewSession(nickname, mode));
      setScreen('opening');
    },
    [nickname]
  );

  const handleOpeningComplete = useCallback(() => {
    setSession((prev) => ({ ...prev, startedAt: Date.now() }));
    setScreen(pendingMode);
  }, [pendingMode]);

  const handleCollectFresh = useCallback((freshId: FreshId) => {
    let outcome = { accepted: false, isComplete: false };
    setSession((prev) => {
      const res = applyFreshCollection(prev, freshId);
      outcome = { accepted: res.accepted, isComplete: res.isComplete };
      if (res.isComplete) {
        window.setTimeout(() => {
          setScreen('finale');
        }, 720);
      }
      return res.session;
    });
    return outcome;
  }, []);

  const handleTapRotten = useCallback(() => {
    setSession((prev) => applyRottenTap(prev).session);
  }, []);

  const handleSwitchToDarkRoom = useCallback(() => {
    setPendingMode('darkroom');
    setSession(createNewSession(nickname, 'darkroom'));
    setScreen('darkroom');
  }, [nickname]);

  const handleExitToHome = useCallback(() => {
    ghostAudio.stopAmbience();
    setDirectCamera(false);
    navigate('/', 'landing');
  }, []);

  const handlePlayAgain = useCallback(() => {
    const mode = session.mode;
    setPendingMode(mode);
    setSession(createNewSession(nickname || session.playerName, mode));
    setScreen(mode);
  }, [nickname, session.mode, session.playerName]);

  if (screen === 'entrance') {
    return <EntranceScreen onBack={handleExitToHome} />;
  }

  if (screen === 'opening') {
    return <CinematicOpening mode={pendingMode} onComplete={handleOpeningComplete} />;
  }

  if (screen === 'camera') {
    return (
      <CameraHunt
        session={session}
        muted={muted}
        initialMotionGranted={motionGranted}
        onToggleMute={handleToggleMute}
        onCollectFresh={handleCollectFresh}
        onTapRotten={handleTapRotten}
        onSwitchToDarkRoom={handleSwitchToDarkRoom}
        onExit={handleExitToHome}
      />
    );
  }

  if (screen === 'darkroom') {
    return (
      <DarkRoomExperience
        session={session}
        muted={muted}
        onToggleMute={handleToggleMute}
        onCollectFresh={handleCollectFresh}
        onTapRotten={handleTapRotten}
        onExit={handleExitToHome}
      />
    );
  }

  if (screen === 'finale') {
    return (
      <GrandFinale
        session={session}
        onPlayAgain={handlePlayAgain}
        onHome={handleExitToHome}
      />
    );
  }

  return (
    <LandingScreen
      nickname={nickname}
      onNicknameChange={setNickname}
      onStartMode={handleStartMode}
      onOpenEntrance={() => navigate('/entrance', 'entrance')}
      cameraDirectMode={directCamera}
    />
  );
}
