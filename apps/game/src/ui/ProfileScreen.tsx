import { useTheme, THEMES, type ThemeMode } from '@patio/theme';
import { useEffect, useState } from 'react';
import { changeLocale, closeProfile } from '../game-actions';
import { useGameStore } from '../game-store';
import { t, type Locale, type TextKey } from '../i18n/texts';
import { getMe } from '../lib/api';
import { ScreenShell } from './ScreenShell';

const MODES: ReadonlyArray<{ mode: ThemeMode; icon: string; label: TextKey }> = [
  { mode: 'light', icon: '☀', label: 'modeLight' },
  { mode: 'dark', icon: '☾', label: 'modeDark' },
  { mode: 'system', icon: '◐', label: 'modeSystem' },
];
const LOCALES: ReadonlyArray<{ locale: Locale; name: string }> = [
  { locale: 'es-UY', name: 'Español' },
  { locale: 'en', name: 'English' },
];

/** Perfil: apodo y puntaje (GET /v1/me), modo, tema e idioma. Sin nivel, sin comparaciones ni metas. */
export function ProfileScreen() {
  const session = useGameStore((s) => s.session);
  const locale = useGameStore((s) => s.locale);
  const cachedScore = useGameStore((s) => s.score);
  const { themeId, mode, setMode, setThemeId } = useTheme();
  const [me, setMe] = useState<{ nickname: string; score: number } | null>(null);

  useEffect(() => {
    if (!session) return;
    let isCurrent = true;
    // Si falla, se queda con el apodo guardado y el puntaje que ya trajo el dia: no hace falta avisar.
    getMe(session.token).then((r) => isCurrent && setMe({ nickname: r.nickname, score: r.score }), () => undefined);
    return () => {
      isCurrent = false;
    };
  }, [session]);

  return (
    <ScreenShell title={t('profileTitle')}>
      <dl className="profile-data">
        <dt>{t('profileNickname')}</dt>
        <dd>{me?.nickname ?? session?.nickname}</dd>
        <dt>{t('profileScore')}</dt>
        <dd>{t('profileScoreValue', { score: me?.score ?? cachedScore })}</dd>
      </dl>
      <fieldset>
        <legend>{t('modeLegend')}</legend>
        <div className="actions">
          {MODES.map((m) => (
            <button key={m.mode} type="button" className={mode === m.mode ? undefined : 'secondary'} aria-pressed={mode === m.mode} onClick={() => setMode(m.mode)}>
              <span aria-hidden="true">{m.icon} </span>
              {t(m.label)}
            </button>
          ))}
        </div>
      </fieldset>
      {THEMES.length > 1 && (
        <div className="field">
          <label htmlFor="theme-select">{t('themeLabel')}</label>
          <select id="theme-select" value={themeId} onChange={(e) => setThemeId(e.target.value)}>
            {THEMES.map((th) => (
              <option key={th.id} value={th.id}>
                {th.name}
              </option>
            ))}
          </select>
        </div>
      )}
      <fieldset>
        <legend>{t('languageLegend')}</legend>
        <div className="actions">
          {LOCALES.map((l) => (
            <button key={l.locale} type="button" lang={l.locale} className={locale === l.locale ? undefined : 'secondary'} aria-pressed={locale === l.locale} onClick={() => void changeLocale(l.locale)}>
              {l.name}
            </button>
          ))}
        </div>
      </fieldset>
      <button type="button" onClick={closeProfile}>
        {t('backToYard')}
      </button>
    </ScreenShell>
  );
}
