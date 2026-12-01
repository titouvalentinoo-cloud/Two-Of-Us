import React, { useState } from 'react';
import {
  Copy,
  Check,
  Hammer,
  Play,
  Settings as SettingsIcon,
  Users,
  Wrench,
  AlertTriangle,
  ArrowLeft,
} from 'lucide-react';
import { Language, PlayerRole, RoomData } from '../types/game';
import { TRANSLATIONS } from '../i18n/translations';
import { isFirebaseConfigured } from '../firebase/config';

interface LobbyScreenProps {
  language: Language;
  activeRoom: RoomData | null;
  localRole: PlayerRole | null;
  errorMsg: string | null;
  onCreateRoom: () => void;
  onJoinRoom: (code: string) => void;
  onToggleReady: () => void;
  onStartChapter: () => void;
  onLeaveRoom: () => void;
  onStartSolo: () => void;
  onOpenSettings: () => void;
}

export const LobbyScreen: React.FC<LobbyScreenProps> = ({
  language,
  activeRoom,
  localRole,
  errorMsg,
  onCreateRoom,
  onJoinRoom,
  onToggleReady,
  onStartChapter,
  onLeaveRoom,
  onStartSolo,
  onOpenSettings,
}) => {
  const t = TRANSLATIONS[language];
  const [joinCode, setJoinCode] = useState('');
  const [copied, setCopied] = useState(false);
  const firebaseReady = isFirebaseConfigured();

  const handleCopy = () => {
    if (!activeRoom) return;
    navigator.clipboard?.writeText(activeRoom.code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  // Waiting Room Lobby View
  if (activeRoom && localRole) {
    const p1Joined = !!activeRoom.players?.p1?.joined;
    const p2Joined = !!activeRoom.players?.p2?.joined;
    const p1Ready = !!activeRoom.players?.p1?.ready;
    const p2Ready = !!activeRoom.players?.p2?.ready;
    const myReady = localRole === 'p1' ? p1Ready : p2Ready;
    const bothJoined = p1Joined && p2Joined;

    return (
      <div
        dir={t.dir}
        className="min-h-screen w-full bg-gradient-to-br from-[#2b180c] via-[#1a110a] to-[#0f0905] flex items-center justify-center p-4"
      >
        <div className="w-full max-w-2xl rounded-3xl bg-stone-950/90 border-2 border-amber-500/40 p-5 sm:p-7 shadow-2xl">
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={onLeaveRoom}
              className="flex items-center gap-1.5 text-xs font-bold text-amber-300/80 hover:text-amber-200"
            >
              <ArrowLeft className="h-4 w-4" />
              {t.leaveRoom}
            </button>
            <button
              onClick={onOpenSettings}
              className="h-9 w-9 rounded-xl bg-stone-900 border border-amber-500/30 flex items-center justify-center text-amber-200"
            >
              <SettingsIcon className="h-4 w-4" />
            </button>
          </div>

          <div className="text-center mb-5">
            <p className="text-xs font-bold uppercase tracking-widest text-amber-400/80 mb-1">
              {t.roomCodeLabel}
            </p>
            <div className="inline-flex items-center gap-3 bg-stone-900 border-2 border-amber-400/60 rounded-2xl px-6 py-2.5">
              <span className="text-3xl sm:text-4xl font-black tracking-[0.28em] text-amber-300">
                {activeRoom.code}
              </span>
              <button
                onClick={handleCopy}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-black active:scale-95"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? t.copied : t.copyCode}
              </button>
            </div>
          </div>

          {/* Players Status Cards */}
          <div className="grid grid-cols-2 gap-3 mb-5">
            <div
              className={`rounded-2xl p-3.5 border-2 ${
                p1Joined
                  ? 'bg-blue-950/50 border-amber-400/60'
                  : 'bg-stone-900/50 border-stone-800'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-black text-amber-300">{t.p1Role}</span>
                {localRole === 'p1' && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-200 font-bold">
                    YOU
                  </span>
                )}
              </div>
              <p className="text-xs text-amber-100/75">
                {p1Ready ? t.readyDone : p1Joined ? t.partnerConnected : t.waitingJoin}
              </p>
            </div>

            <div
              className={`rounded-2xl p-3.5 border-2 ${
                p2Joined
                  ? 'bg-red-950/50 border-sky-400/60'
                  : 'bg-stone-900/50 border-stone-800'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-black text-sky-300">{t.p2Role}</span>
                {localRole === 'p2' && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-400/20 text-sky-200 font-bold">
                    YOU
                  </span>
                )}
              </div>
              <p className="text-xs text-amber-100/75">
                {!p2Joined
                  ? t.waitingForPartner
                  : p2Ready
                  ? t.readyDone
                  : t.partnerConnected}
              </p>
            </div>
          </div>

          {/* Ready / Start Chapter 1 Trigger */}
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={onToggleReady}
              className={`flex-1 py-3 rounded-2xl font-black text-sm border-2 transition active:scale-95 ${
                myReady
                  ? 'bg-emerald-600 border-emerald-300 text-white'
                  : 'bg-stone-800 border-amber-500/40 text-amber-200 hover:bg-stone-700'
              }`}
            >
              {myReady ? t.readyDone : t.readyBtn}
            </button>

            {bothJoined && (
              <button
                onClick={onStartChapter}
                className="flex-1 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-stone-950 font-black text-sm shadow-xl flex items-center justify-center gap-2 active:scale-95"
              >
                <Play className="h-4 w-4 fill-current" />
                {t.startChapter}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Title Screen
  return (
    <div
      dir={t.dir}
      className="min-h-screen w-full bg-gradient-to-br from-[#2b180c] via-[#1a110a] to-[#0f0905] flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
    >
      <div className="w-full max-w-3xl rounded-3xl bg-stone-950/90 border-2 border-amber-500/40 p-5 sm:p-7 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-[10px] font-extrabold tracking-widest text-amber-300 mb-2">
              {t.chapterBadge}
            </span>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-400 to-orange-500">
              {t.title}
            </h1>
            <p className="text-xs sm:text-sm text-amber-100/80 font-medium">
              {t.subtitle}
            </p>
          </div>
          <button
            onClick={onOpenSettings}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-stone-900 border border-amber-500/30 text-amber-200 text-xs font-bold hover:bg-stone-800 shrink-0"
          >
            <SettingsIcon className="h-4 w-4" />
            <span className="hidden sm:inline">{t.settings}</span>
          </button>
        </div>

        {/* Firebase Missing Warning */}
        {!firebaseReady && (
          <div className="mb-4 rounded-2xl bg-amber-950/50 border border-amber-500/40 p-3 flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-extrabold text-amber-300">
                  {t.firebaseMissingTitle}
                </div>
                <div className="text-[11px] text-amber-100/75 leading-snug">
                  {t.firebaseMissingDesc}
                </div>
              </div>
            </div>
            <button
              onClick={onOpenSettings}
              className="shrink-0 px-3 py-1.5 rounded-xl bg-amber-500 text-stone-950 text-xs font-black"
            >
              {t.configureFirebase}
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="mb-4 rounded-xl bg-red-950/70 border border-red-500/50 px-3 py-2 text-xs font-bold text-red-200">
            {errorMsg}
          </div>
        )}

        {/* Primary 2-Phone Online Co-op Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
          {/* P1 Create Room */}
          <button
            onClick={onCreateRoom}
            disabled={!firebaseReady}
            className="group rounded-2xl bg-gradient-to-br from-blue-950/80 to-stone-900 border-2 border-amber-400/50 hover:border-amber-300 disabled:opacity-50 p-4 text-start transition active:scale-[0.98]"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="h-10 w-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300">
                <Wrench className="h-5 w-5" />
              </div>
              <span className="text-[11px] font-bold text-amber-300/90">{t.p1Role}</span>
            </div>
            <div className="text-base font-black text-amber-100 group-hover:text-amber-300">
              {t.createRoom}
            </div>
          </button>

          {/* P2 Join Partner */}
          <div className="rounded-2xl bg-gradient-to-br from-red-950/70 to-stone-900 border-2 border-sky-400/40 p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <div className="h-10 w-10 rounded-xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center text-sky-300">
                <Hammer className="h-5 w-5" />
              </div>
              <span className="text-[11px] font-bold text-sky-300/90">{t.p2Role}</span>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={4}
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder={t.enterCodePlaceholder}
                className="w-28 flex-1 rounded-xl bg-stone-950 border border-sky-400/40 px-3 py-2 text-sm font-black tracking-widest uppercase text-amber-100 placeholder:text-stone-500 focus:outline-none focus:border-sky-300"
              />
              <button
                onClick={() => onJoinRoom(joinCode)}
                disabled={!firebaseReady || joinCode.trim().length < 4}
                className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-stone-950 font-black text-xs active:scale-95"
              >
                {t.joinPartner}
              </button>
            </div>
          </div>
        </div>

        {/* Secondary Solo Practice (Tag-Team) */}
        <button
          onClick={onStartSolo}
          className="w-full rounded-2xl bg-stone-900/90 hover:bg-stone-800 border border-amber-500/30 p-3.5 flex items-center justify-between transition active:scale-[0.99]"
        >
          <div className="flex items-center gap-3 text-start">
            <div className="h-9 w-9 rounded-xl bg-amber-500/15 flex items-center justify-center text-amber-300">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-amber-100">
                {t.soloPractice}
              </div>
              <div className="text-[11px] text-amber-100/65">{t.soloSubtitle}</div>
            </div>
          </div>
          <Play className="h-4 w-4 text-amber-400" />
        </button>
      </div>
    </div>
  );
};
