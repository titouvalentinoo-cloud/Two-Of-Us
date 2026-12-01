import React, { useEffect, useRef, useState } from 'react';
import {
  GameMode,
  GameSettings,
  InputState,
  PlayerRole,
  PlayerSyncState,
  RoomData,
  WorldState,
} from './types/game';
import { TRANSLATIONS } from './i18n/translations';
import { soundEngine } from './audio/soundEngine';
import {
  createInitialWorldState,
  createRoom,
  generateRoomCode,
  joinRoom,
  resetRoomWorld,
  setPlayerReady,
  startRoomChapter,
  subscribePartnerState,
  subscribeRoom,
  subscribeWorldState,
} from './firebase/roomService';
import { LobbyScreen } from './components/LobbyScreen';
import { GameScene, PartnerScreenIndicator } from './components/GameScene';
import { TouchHUD } from './components/TouchHUD';
import { SettingsModal } from './components/SettingsModal';

const SETTINGS_KEY = 'twoofus_settings';

function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) return JSON.parse(raw) as GameSettings;
  } catch {
    // ignore
  }
  return {
    graphics: 'low',
    fpsCap: 60,
    language: 'en',
    soundEnabled: true,
  };
}

export function App() {
  const [settings, setSettings] = useState<GameSettings>(loadSettings);
  const [showSettings, setShowSettings] = useState(false);

  const [mode, setMode] = useState<GameMode | null>(null);
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [activeRoom, setActiveRoom] = useState<RoomData | null>(null);
  const [localRole, setLocalRole] = useState<PlayerRole>('p1');
  const [inGame, setInGame] = useState(false);
  const [lobbyError, setLobbyError] = useState<string | null>(null);

  const [world, setWorld] = useState<WorldState>(createInitialWorldState);
  const [remotePartnerState, setRemotePartnerState] =
    useState<PlayerSyncState | null>(null);
  const [currentZone, setCurrentZone] = useState(1);
  const [respawning, setRespawning] = useState(false);
  const [partnerIndicator, setPartnerIndicator] =
    useState<PartnerScreenIndicator>({
      visible: false,
      angleDeg: 0,
      edgeX: 50,
      edgeY: 50,
      distanceMeters: 0,
    });

  const inputRef = useRef<InputState>({
    moveX: 0,
    jumpPressed: false,
    jumpHeld: false,
    powerPressed: false,
    pingPressed: false,
  });

  const t = TRANSLATIONS[settings.language];

  useEffect(() => {
    soundEngine.setEnabled(settings.soundEnabled);
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }, [settings]);

  // Subscribe to Room metadata when in online lobby/game
  useEffect(() => {
    if (!roomCode) return;
    const unsubRoom = subscribeRoom(roomCode, (data) => {
      setActiveRoom(data);
      if (data?.status === 'playing') {
        setInGame(true);
      }
    });
    return () => unsubRoom();
  }, [roomCode]);

  // Subscribe to partner state & world state when in online game
  useEffect(() => {
    if (mode !== 'online' || !roomCode || !inGame) return;
    const partnerRole: PlayerRole = localRole === 'p1' ? 'p2' : 'p1';
    const unsubPartner = subscribePartnerState(roomCode, partnerRole, (s) => {
      setRemotePartnerState(s);
    });
    const unsubWorld = subscribeWorldState(roomCode, (w) => {
      setWorld(w);
    });
    return () => {
      unsubPartner();
      unsubWorld();
    };
  }, [mode, roomCode, inGame, localRole]);

  // Keyboard controls for PC testing (A/D, Space, E, F, Tab)
  useEffect(() => {
    if (!inGame) return;
    const keys = new Set<string>();

    const updateMove = () => {
      const left = keys.has('KeyA') || keys.has('ArrowLeft');
      const right = keys.has('KeyD') || keys.has('ArrowRight');
      inputRef.current.moveX = (right ? 1 : 0) - (left ? 1 : 0);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      keys.add(e.code);
      if (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') {
        inputRef.current.jumpPressed = true;
        inputRef.current.jumpHeld = true;
      }
      if (e.code === 'KeyE') {
        inputRef.current.powerPressed = true;
      }
      if (e.code === 'KeyF') {
        inputRef.current.pingPressed = true;
      }
      if (e.code === 'Tab' && mode === 'solo') {
        e.preventDefault();
        setLocalRole((prev) => (prev === 'p1' ? 'p2' : 'p1'));
      }
      updateMove();
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
      if (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') {
        inputRef.current.jumpHeld = false;
      }
      updateMove();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [inGame, mode]);

  const handleCreateRoom = async () => {
    setLobbyError(null);
    const code = generateRoomCode();
    try {
      await createRoom(code);
      setMode('online');
      setLocalRole('p1');
      setRoomCode(code);
    } catch {
      setLobbyError(t.firebaseMissingTitle);
    }
  };

  const handleJoinRoom = async (code: string) => {
    setLobbyError(null);
    const clean = code.trim().toUpperCase();
    const res = await joinRoom(clean);
    if (!res.ok) {
      if (res.error === 'not_found') setLobbyError(t.roomNotFound);
      else if (res.error === 'full') setLobbyError(t.roomFull);
      else setLobbyError(t.firebaseMissingTitle);
      return;
    }
    setMode('online');
    setLocalRole('p2');
    setRoomCode(clean);
  };

  const handleToggleReady = async () => {
    if (!roomCode || !activeRoom) return;
    const currentReady =
      localRole === 'p1'
        ? !!activeRoom.players?.p1?.ready
        : !!activeRoom.players?.p2?.ready;
    await setPlayerReady(roomCode, localRole, !currentReady);
  };

  const handleStartChapter = async () => {
    if (!roomCode) return;
    await startRoomChapter(roomCode);
  };

  const handleStartSolo = () => {
    setMode('solo');
    setLocalRole('p1');
    setRoomCode(null);
    setWorld(createInitialWorldState());
    setInGame(true);
  };

  const handleExitToLobby = () => {
    setInGame(false);
    setMode(null);
    setRoomCode(null);
    setActiveRoom(null);
    setWorld(createInitialWorldState());
  };

  const handleReplayChapter = async () => {
    if (mode === 'online' && roomCode) {
      await resetRoomWorld(roomCode);
    } else {
      setWorld(createInitialWorldState());
    }
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#1a110a]">
      {!inGame ? (
        <LobbyScreen
          language={settings.language}
          activeRoom={activeRoom}
          localRole={roomCode ? localRole : null}
          errorMsg={lobbyError}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onToggleReady={handleToggleReady}
          onStartChapter={handleStartChapter}
          onLeaveRoom={handleExitToLobby}
          onStartSolo={handleStartSolo}
          onOpenSettings={() => setShowSettings(true)}
        />
      ) : (
        <>
          <GameScene
            mode={mode || 'solo'}
            roomCode={roomCode}
            localRole={localRole}
            settings={settings}
            inputRef={inputRef}
            world={world}
            setWorldLocal={setWorld}
            remotePartnerState={remotePartnerState}
            p1Tag={t.p1Tag}
            p2Tag={t.p2Tag}
            onZoneChange={setCurrentZone}
            onRespawnBanner={setRespawning}
            onPartnerIndicator={setPartnerIndicator}
          />
          <TouchHUD
            mode={mode || 'solo'}
            roomCode={roomCode}
            localRole={localRole}
            language={settings.language}
            currentZone={currentZone}
            respawning={respawning}
            chapterComplete={world.chapterComplete}
            partnerIndicator={partnerIndicator}
            inputRef={inputRef}
            onSwapSoloRole={() =>
              setLocalRole((prev) => (prev === 'p1' ? 'p2' : 'p1'))
            }
            onOpenSettings={() => setShowSettings(true)}
            onReplayChapter={handleReplayChapter}
            onExitToLobby={handleExitToLobby}
          />
        </>
      )}

      {showSettings && (
        <SettingsModal
          settings={settings}
          onChange={setSettings}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}

export default App;
