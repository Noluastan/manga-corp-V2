import React from 'react';

const defaults = {
  mode: 'simple',
  readingDir: 'rtl',
  limitWidth: true,
  limitHeight: true,
  limitWidthPx: 1100,
  limitHeightPx: 2800,
};

const Ctx = React.createContext({ settings: defaults, setSettings: () => {} });

export function ReaderSettingsProvider({ children }) {
  const [settings, setSettings] = React.useState(() => {
    try {
  const saved = localStorage.getItem('reader.settings');
  if (!saved) return defaults;
  const parsed = { ...defaults, ...JSON.parse(saved) };
  // migrate any legacy 'double' mode to 'webtoon'
  if (parsed.mode === 'double') parsed.mode = 'webtoon';
  delete parsed.offsetDouble;
  // drop legacy 'fit' key if present
  delete parsed.fit;
  // coerce numeric limits if present as strings or missing
  parsed.limitWidthPx = Number(parsed.limitWidthPx) || defaults.limitWidthPx;
  parsed.limitHeightPx = Number(parsed.limitHeightPx) || defaults.limitHeightPx;
  return parsed;
    } catch {
      return defaults;
    }
  });

  React.useEffect(() => {
    localStorage.setItem('reader.settings', JSON.stringify(settings));
  }, [settings]);

  return <Ctx.Provider value={{ settings, setSettings }}>{children}</Ctx.Provider>;
}

export function useReaderSettings() {
  return React.useContext(Ctx);
}
