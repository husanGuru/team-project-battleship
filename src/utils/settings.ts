export interface Settings {
  music: boolean;
  sounds: boolean;
}

const STORAGE_KEY = 'battleship-settings';
const DEFAULT_SETTINGS: Settings = { music: true, sounds: true };

export const parseSettings = (raw: string | null): Settings => {
  if (!raw) return { ...DEFAULT_SETTINGS };
  try {
    const data = JSON.parse(raw);
    return {
      music: typeof data?.music === 'boolean' ? data.music : DEFAULT_SETTINGS.music,
      sounds: typeof data?.sounds === 'boolean' ? data.sounds : DEFAULT_SETTINGS.sounds,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
};

let settings = parseSettings(localStorage.getItem(STORAGE_KEY));
const listeners: ((settings: Settings) => void)[] = [];

export const getSettings = (): Settings => settings;

export const updateSettings = (changes: Partial<Settings>): void => {
  settings = { ...settings, ...changes };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  listeners.forEach((cb) => cb(settings));
};

export const onSettingsChange = (cb: (settings: Settings) => void): void => {
  listeners.push(cb);
};
