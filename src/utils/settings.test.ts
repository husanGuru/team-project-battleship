import { getSettings, onSettingsChange, parseSettings, updateSettings } from './settings';

describe('parseSettings', () => {
  it('returns defaults when nothing is saved', () => {
    expect(parseSettings(null)).toEqual({ music: true, sounds: true });
  });

  it('reads saved values', () => {
    expect(parseSettings('{"music":false,"sounds":true}')).toEqual({ music: false, sounds: true });
  });

  it('returns defaults for broken json', () => {
    expect(parseSettings('{oops')).toEqual({ music: true, sounds: true });
  });

  it('ignores values with wrong type', () => {
    expect(parseSettings('{"music":"no","sounds":false}')).toEqual({ music: true, sounds: false });
  });
});

describe('updateSettings', () => {
  it('saves settings to localStorage and notifies listeners', () => {
    const listener = vi.fn();
    onSettingsChange(listener);

    updateSettings({ sounds: false });

    expect(getSettings().sounds).toBe(false);
    expect(parseSettings(localStorage.getItem('battleship-settings')).sounds).toBe(false);
    expect(listener).toHaveBeenCalledWith(expect.objectContaining({ sounds: false }));
  });
});
