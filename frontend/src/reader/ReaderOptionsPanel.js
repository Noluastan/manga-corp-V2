import React from 'react';
import { useReaderSettings } from './ReaderSettingsContext';
import './reader.css';

export default function ReaderOptionsPanel() {
  const { settings, setSettings } = useReaderSettings();
  const up = (k) => (v) => setSettings((s) => ({ ...s, [k]: v }));
  const pct = (val, min, max) => Math.max(0, Math.min(100, Math.round(((val - min) / (max - min)) * 100)));

  // Fullscreen handling
  const [isFs, setIsFs] = React.useState(() => !!(document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement));
  React.useEffect(() => {
    const onFsChange = () => {
      const active = !!(document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement);
      setIsFs(active);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    document.addEventListener('msfullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange);
      document.removeEventListener('msfullscreenchange', onFsChange);
    };
  }, []);
  const toggleFullscreen = () => {
    const el = document.documentElement;
    const active = !!(document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement);
    if (!active) {
      if (el.requestFullscreen) el.requestFullscreen();
      else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      else if (el.msRequestFullscreen) el.msRequestFullscreen();
    } else {
      if (document.exitFullscreen) document.exitFullscreen();
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      else if (document.msExitFullscreen) document.msExitFullscreen();
    }
  };

  const btnCls = (active) => `button w-[200px] h-[36px] flex items-center justify-center text-center ${active ? 'button--active' : ''}`;
  const lblBase = 'reader-label w-[200px] h-[36px] flex items-center space-x-2 px-2.5 py-1.5 rounded-md text-sm cursor-pointer border';

  return (
  <aside className="reader-panel w-64 p-4 rounded-lg space-y-6 shadow-lg/30">
      {/* Mode de lecture */}
      <div>
  <h2 className="font-semibold mb-2">Mode de lecture</h2>
        <div className="flex flex-col space-y-2">
          {/* Simple / Webtoon */}
          <button className={btnCls(settings.mode === 'simple')} onClick={() => up('mode')('simple')}>
            <span>Simple</span>
          </button>
          <button className={btnCls(settings.mode === 'webtoon')} onClick={() => up('mode')('webtoon')}>
            <span>Webtoon</span>
          </button>
          {/* Décalage double page removed for Webtoon */}

          {/* Direction */}
          <button className={btnCls(settings.readingDir === 'rtl')} onClick={() => up('readingDir')('rtl')}>
            <span>Droite à Gauche</span>
          </button>
          <button className={btnCls(settings.readingDir === 'ltr')} onClick={() => up('readingDir')('ltr')}>
            <span>Gauche à Droite</span>
          </button>
        </div>
      </div>

      {/* Ajustement */}
      <div>
  <h2 className="font-semibold mb-2">Ajustement</h2>
        <div className="flex flex-col space-y-2">
          {/* Fullscreen toggle */}
          <button className={btnCls(isFs)} onClick={toggleFullscreen}>
            <span>Plein écran</span>
          </button>
          {/* Toggles */}

          <label className={`${lblBase} ${settings.limitHeight ? 'label-active' : ''}`}>
            <input
              type="checkbox"
              className="h-4 w-4 text-blue-600"
              checked={settings.limitHeight}
              onChange={(e) => up('limitHeight')(e.target.checked)}
            />
            <span>Limiter la hauteur</span>
          </label>
            {settings.limitHeight && (
              <div className="flex items-center gap-2 px-1">
                <input
                  type="range"
                  min={480}
                  max={2800}
                  step={20}
                  value={settings.limitHeightPx}
                  onChange={(e) => up('limitHeightPx')(parseInt(e.target.value, 10))}
                  className="flex-1"
                  style={{ ['--range-progress']: `${pct(settings.limitHeightPx, 480, 2800)}%` }}
                />
                <span className="text-sm reader-muted min-w-[56px] text-right">{settings.limitHeightPx}px</span>
              </div>
            )}

          <label className={`${lblBase} ${settings.limitWidth ? 'label-active' : ''}`}>
            <input
              type="checkbox"
              className="h-4 w-4 text-blue-600"
              checked={settings.limitWidth}
              onChange={(e) => up('limitWidth')(e.target.checked)}
            />
            <span>Limiter la largeur</span>
          </label>
            {settings.limitWidth && (
              <div className="flex items-center gap-2 px-1">
                <input
                  type="range"
                  min={600}
                  max={2800}
                  step={20}
                  value={settings.limitWidthPx}
                  onChange={(e) => up('limitWidthPx')(parseInt(e.target.value, 10))}
                  className="flex-1"
                  style={{ ['--range-progress']: `${pct(settings.limitWidthPx, 600, 2800)}%` }}
                />
                <span className="text-sm reader-muted min-w-[56px] text-right">{settings.limitWidthPx}px</span>
              </div>
            )}
        </div>
      </div>
    </aside>
  );
}
