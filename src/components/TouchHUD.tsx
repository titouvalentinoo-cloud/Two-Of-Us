import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  Bell,
  Hammer,
  RefreshCw,
  Settings as SettingsIcon,
  Sparkles,
  LogOut,
} from 'lucide-react';
import { GameMode, InputState, Language, PlayerRole } from '../types/game';
import { TRANSLATIONS } from '../i18n/translations';
import { PartnerScreenIndicator } from './GameScene';

interface TouchHUDProps {
  mode: GameMode;
  roomCode: string | null;
  localRole: PlayerRole;
  language: Language;
  currentZone: number;
  respawning: boolean;
  chapterComplete: boolean;
  partnerIndicator: PartnerScreenIndicator;
  inputRef: React.MutableRefObject<InputState>;
  onSwapSoloRole: () => void;
  onOpenSettings: () => void;
  onReplayChapter: () => void;
  onExitToLobby: () => void;
}

export const TouchHUD: React.FC<TouchHUDProps> = ({
  mode,
  roomCode,
  localRole,
  language,
  currentZone,
  respawning,
  chapterComplete,
  partnerIndicator,
  inputRef,
  onSwapSoloRole,
  onOpenSettings,
  onReplayChapter,
  onExitToLobby,
}) => {
  const t = TRANSLATIONS[language];
  const [knobX, setKnobX] = useState(0);
  const stickPointerId = useRef<number | null>(null);
  const stickOriginX = useRef<number>(0);

  const zoneInfo = [
    { title: t.zones.z1Title, hint: t.zones.z1Hint },
    { title: t.zones.z2Title, hint: t.zones.z2Hint },
    { title: t.zones.z3Title, hint: t.zones.z3Hint },
    { title: t.zones.z4Title, hint: t.zones.z4Hint },
    { title: t.zones.z5Title, hint: t.zones.z5Hint },
  ][Math.max(0, Math.min(4, currentZone - 1))];

  const handleStickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    stickPointerId.current = e.pointerId;
    const rect = e.currentTarget.getBoundingClientRect();
    stickOriginX.current = rect.left + rect.width / 2;
    updateStick(e.clientX);
  };

  const handleStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerId.current !== e.pointerId) return;
    updateStick(e.clientX);
  };

  const handleStickUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerId.current !== e.pointerId) return;
    stickPointerId.current = null;
    setKnobX(0);
    inputRef.current.moveX = 0;
  };

  const updateStick = (clientX: number) => {
    const maxRadius = 42;
    const dx = Math.max(-maxRadius, Math.min(maxRadius, clientX - stickOriginX.current));
    setKnobX(dx);
    const norm = dx / maxRadius;
    inputRef.current.moveX = Math.abs(norm) < 0.14 ? 0 : norm;
  };

  const isP1 = localRole === 'p1';

  return (
    <div
      dir={t.dir}
      className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4"
    >
      {/* Top Bar */}
      <div className="flex items-start justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            onClick={onExitToLobby}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-stone-900/80 border border-amber-500/30 text-amber-200 active:scale-95"
            title={t.leaveRoom}
          >
            <LogOut className="h-4 w-4" />
          </button>
          <div
            className={`px-3 py-1.5 rounded-xl border text-xs font-bold shadow-md ${
              isP1
                ? 'bg-blue-950/85 border-amber-400/50 text-amber-200'
                : 'bg-red-950/85 border-sky-400/50 text-sky-200'
            }`}
          >
            {isP1 ? t.p1Tag : t.p2Tag}
            {roomCode ? ` • #${roomCode}` : ''}
          </div>
        </div>

        {/* Zone Hint Banner */}
        <div className="hidden sm:flex flex-col items-center bg-stone-950/80 border border-amber-500/30 rounded-2xl px-4 py-1.5 max-w-lg text-center shadow-lg">
          <span className="text-xs font-extrabold text-amber-300 tracking-wide">
            {zoneInfo.title}
          </span>
          <span className="text-[11px] text-amber-100/85 leading-tight">
            {zoneInfo.hint}
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          {mode === 'solo' && (
            <button
              onClick={onSwapSoloRole}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-600/90 hover:bg-amber-500 text-stone-950 font-extrabold text-xs shadow-lg active:scale-95"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {t.swap}
            </button>
          )}
          <button
            onClick={onOpenSettings}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-stone-900/80 border border-amber-500/30 text-amber-200 active:scale-95"
          >
            <SettingsIcon className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Mobile compact zone hint */}
      <div className="sm:hidden mx-auto bg-stone-950/75 border border-amber-500/25 rounded-xl px-3 py-1 text-center max-w-xs">
        <div className="text-[11px] font-bold text-amber-300">{zoneInfo.title}</div>
        <div className="text-[10px] text-amber-100/80 leading-tight">{zoneInfo.hint}</div>
      </div>

      {/* Off-Screen Partner Directional Indicator */}
      {partnerIndicator.visible && (
        <div
          style={{
            left: `${partnerIndicator.edgeX}%`,
            top: `${partnerIndicator.edgeY}%`,
            transform: 'translate(-50%, -50%)',
          }}
          className="fixed z-30 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500 text-stone-950 font-extrabold text-xs shadow-xl border-2 border-white animate-pulse"
        >
          <span
            style={{ transform: `rotate(${partnerIndicator.angleDeg}deg)` }}
            className="inline-flex"
          >
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
          <span>{isP1 ? t.p2Tag : t.p1Tag}</span>
          <span className="bg-stone-950/20 px-1.5 rounded-full">
            {partnerIndicator.distanceMeters}m
          </span>
        </div>
      )}

      {/* Respawn Banner */}
      {respawning && (
        <div className="mx-auto my-auto bg-stone-950/90 border border-amber-400/60 text-amber-200 px-5 py-2.5 rounded-2xl text-sm font-bold shadow-2xl">
          {t.respawning}
        </div>
      )}

      {/* Chapter 1 Complete Overlay */}
      {chapterComplete && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="max-w-md w-full rounded-3xl bg-gradient-to-b from-amber-950 to-stone-950 border-2 border-amber-400 p-6 text-center shadow-2xl">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-amber-400/20 text-amber-300">
              <Sparkles className="h-8 w-8" />
            </div>
            <h2 className="text-2xl font-black text-amber-300 mb-2">
              {t.chapterComplete}
            </h2>
            <p className="text-sm text-amber-100/85 mb-6">{t.chapterCompleteDesc}</p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={onReplayChapter}
                className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-extrabold text-sm active:scale-95"
              >
                {t.playAgain}
              </button>
              <button
                onClick={onExitToLobby}
                className="px-5 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-amber-100 font-bold text-sm border border-amber-500/30 active:scale-95"
              >
                {t.backToLobby}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Landscape Touch Controls */}
      <div className="flex items-end justify-between gap-4 pb-1">
        {/* Left Virtual Thumbstick */}
        <div
          onPointerDown={handleStickDown}
          onPointerMove={handleStickMove}
          onPointerUp={handleStickUp}
          onPointerCancel={handleStickUp}
          className="pointer-events-auto relative h-28 w-28 sm:h-32 sm:w-32 rounded-full bg-stone-950/55 border-2 border-amber-400/40 backdrop-blur-sm flex items-center justify-center touch-none"
        >
          <div className="absolute inset-x-3 h-0.5 bg-amber-400/20 rounded-full" />
          <div
            style={{ transform: `translateX(${knobX}px)` }}
            className="h-12 w-12 sm:h-14 sm:w-14 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 shadow-lg border-2 border-amber-200/80 transition-transform duration-75"
          />
        </div>

        {/* PC hint in center */}
        <div className="hidden md:block text-[11px] text-amber-200/50 font-medium pb-2">
          {t.controlsHint}
        </div>

        {/* Right Ergonomic Action Buttons */}
        <div className="pointer-events-auto flex items-end gap-3">
          {/* PING Button */}
          <button
            onPointerDown={() => {
              inputRef.current.pingPressed = true;
            }}
            className="h-14 w-14 rounded-full bg-amber-400/20 border-2 border-amber-300/70 text-amber-200 flex flex-col items-center justify-center active:scale-90 touch-none"
          >
            <Bell className="h-4 w-4" />
            <span className="text-[10px] font-extrabold">{t.ping}</span>
          </button>

          {/* POWER Button (Nail / Smash) */}
          <button
            onPointerDown={() => {
              inputRef.current.powerPressed = true;
            }}
            className={`h-20 w-20 rounded-full border-2 flex flex-col items-center justify-center shadow-xl active:scale-90 touch-none ${
              isP1
                ? 'bg-gradient-to-br from-amber-500 to-orange-600 border-amber-200 text-stone-950'
                : 'bg-gradient-to-br from-sky-500 to-blue-700 border-sky-200 text-white'
            }`}
          >
            <Hammer className="h-6 w-6" />
            <span className="text-xs font-black mt-0.5">
              {isP1 ? t.nail : t.smash}
            </span>
          </button>

          {/* JUMP Button */}
          <button
            onPointerDown={() => {
              inputRef.current.jumpPressed = true;
              inputRef.current.jumpHeld = true;
            }}
            onPointerUp={() => {
              inputRef.current.jumpHeld = false;
            }}
            onPointerCancel={() => {
              inputRef.current.jumpHeld = false;
            }}
            className="h-24 w-24 rounded-full bg-gradient-to-br from-emerald-500 to-green-700 border-2 border-emerald-200 text-white font-black text-sm shadow-xl active:scale-90 touch-none"
          >
            {t.jump}
          </button>
        </div>
      </div>
    </div>
  );
};
