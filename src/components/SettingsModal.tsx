import React, { useState } from 'react';
import { X, Volume2, VolumeX, Database, Check } from 'lucide-react';
import { FpsCap, GameSettings, GraphicsQuality, Language } from '../types/game';
import { TRANSLATIONS } from '../i18n/translations';
import {
  clearCustomFirebaseConfig,
  getStoredFirebaseConfig,
  saveCustomFirebaseConfig,
} from '../firebase/config';

interface SettingsModalProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onChange,
  onClose,
}) => {
  const t = TRANSLATIONS[settings.language];
  const existingCfg = getStoredFirebaseConfig();
  const [fbText, setFbText] = useState(
    existingCfg ? JSON.stringify(existingCfg, null, 2) : ''
  );
  const [fbStatus, setFbStatus] = useState<'idle' | 'saved' | 'error'>('idle');

  const handleSaveFb = async () => {
    const ok = await saveCustomFirebaseConfig(fbText);
    setFbStatus(ok ? 'saved' : 'error');
    setTimeout(() => setFbStatus('idle'), 2000);
  };

  return (
    <div
      dir={t.dir}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-stone-950 border-2 border-amber-500/40 p-5 sm:p-6 shadow-2xl text-amber-50">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl font-black text-amber-300">{t.settingsTitle}</h2>
          <button
            onClick={onClose}
            className="h-9 w-9 rounded-xl bg-stone-900 border border-amber-500/30 flex items-center justify-center text-amber-200 hover:bg-stone-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4">
          {/* Graphics Quality */}
          <div>
            <label className="block text-xs font-bold text-amber-300/90 uppercase mb-2">
              {t.graphicsQuality}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                <button
                  key={q}
                  onClick={() => onChange({ ...settings, graphics: q })}
                  className={`py-2 px-2 rounded-xl text-xs font-bold border transition ${
                    settings.graphics === q
                      ? 'bg-amber-500 text-stone-950 border-amber-300'
                      : 'bg-stone-900 text-amber-100 border-stone-700'
                  }`}
                >
                  {q === 'low' ? t.low : q === 'medium' ? t.medium : t.high}
                </button>
              ))}
            </div>
          </div>

          {/* FPS Cap */}
          <div>
            <label className="block text-xs font-bold text-amber-300/90 uppercase mb-2">
              {t.fpsCap}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {([30, 60, 90] as FpsCap[]).map((fps) => (
                <button
                  key={fps}
                  onClick={() => onChange({ ...settings, fpsCap: fps })}
                  className={`py-2 rounded-xl text-xs font-bold border transition ${
                    settings.fpsCap === fps
                      ? 'bg-amber-500 text-stone-950 border-amber-300'
                      : 'bg-stone-900 text-amber-100 border-stone-700'
                  }`}
                >
                  {fps} FPS
                </button>
              ))}
            </div>
          </div>

          {/* Language & Audio */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-amber-300/90 uppercase mb-2">
                {t.languageLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['en', 'ar'] as Language[]).map((lang) => (
                  <button
                    key={lang}
                    onClick={() => onChange({ ...settings, language: lang })}
                    className={`py-2 rounded-xl text-xs font-bold border ${
                      settings.language === lang
                        ? 'bg-amber-500 text-stone-950 border-amber-300'
                        : 'bg-stone-900 text-amber-100 border-stone-700'
                    }`}
                  >
                    {lang === 'en' ? 'English' : 'العربية'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-amber-300/90 uppercase mb-2">
                {t.soundFx}
              </label>
              <button
                onClick={() =>
                  onChange({ ...settings, soundEnabled: !settings.soundEnabled })
                }
                className={`w-full py-2 px-3 rounded-xl text-xs font-bold border flex items-center justify-center gap-2 ${
                  settings.soundEnabled
                    ? 'bg-emerald-600/80 text-white border-emerald-400'
                    : 'bg-stone-900 text-stone-400 border-stone-700'
                }`}
              >
                {settings.soundEnabled ? (
                  <Volume2 className="h-4 w-4" />
                ) : (
                  <VolumeX className="h-4 w-4" />
                )}
                {settings.soundEnabled ? t.on : t.off}
              </button>
            </div>
          </div>

          {/* Firebase Config */}
          <div className="pt-2 border-t border-stone-800">
            <label className="flex items-center gap-1.5 text-xs font-bold text-amber-300/90 uppercase mb-1">
              <Database className="h-3.5 w-3.5" />
              {t.firebaseConfigLabel}
            </label>
            <p className="text-[11px] text-amber-100/70 mb-2">
              {t.firebasePasteHint}
            </p>
            <textarea
              rows={3}
              value={fbText}
              onChange={(e) => setFbText(e.target.value)}
              placeholder='{"apiKey":"...","databaseURL":"https://...firebaseio.com","projectId":"..."}'
              className="w-full rounded-xl bg-stone-900 border border-stone-700 p-2.5 text-[11px] font-mono text-amber-100 focus:outline-none focus:border-amber-400"
            />
            <div className="flex items-center gap-2 mt-2">
              <button
                onClick={handleSaveFb}
                className="px-3 py-1.5 rounded-lg bg-amber-500 text-stone-950 text-xs font-extrabold flex items-center gap-1"
              >
                {fbStatus === 'saved' && <Check className="h-3.5 w-3.5" />}
                {t.saveFirebase}
              </button>
              <button
                onClick={async () => {
                  await clearCustomFirebaseConfig();
                  setFbText('');
                }}
                className="px-3 py-1.5 rounded-lg bg-stone-800 text-amber-200 text-xs font-bold"
              >
                {t.clearFirebase}
              </button>
              {fbStatus === 'error' && (
                <span className="text-xs text-red-400">Invalid JSON</span>
              )}
            </div>
          </div>
        </div>

        <button
          onClick={onClose}
          className="mt-6 w-full py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-black text-sm shadow-lg"
        >
          {t.close}
        </button>
      </div>
    </div>
  );
};
