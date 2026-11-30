import settingsIcon from '../assets/icons/settings.svg';
import closeIcon from '../assets/icons/close.svg';
import musicIcon from '../assets/icons/music.svg';
import soundIcon from '../assets/icons/sound.svg';
import { Settings, getSettings, updateSettings } from '../utils/settings';

export const initSettingsPanel = (): void => {
  const wrapper = document.createElement('div');
  wrapper.className = 'settings';
  wrapper.innerHTML = `
    <button class="settings__toggle" title="Настройки">
      <img src="${settingsIcon}" alt="Настройки" />
    </button>

    <div class="settings__panel hidden">
      <div class="settings__header">
        <h3>Настройки</h3>
        <button class="settings__close" title="Закрыть">
          <img src="${closeIcon}" alt="Закрыть" />
        </button>
      </div>

      <label class="settings__option">
        <img src="${musicIcon}" alt="" />
        <span>Музыка</span>
        <input type="checkbox" data-key="music" />
      </label>

      <label class="settings__option">
        <img src="${soundIcon}" alt="" />
        <span>Звуки выстрелов</span>
        <input type="checkbox" data-key="sounds" />
      </label>
    </div>
  `;
  document.body.appendChild(wrapper);

  const panel = wrapper.querySelector('.settings__panel') as HTMLElement;
  const checkboxes = wrapper.querySelectorAll<HTMLInputElement>('input[data-key]');

  checkboxes.forEach((checkbox) => {
    const key = checkbox.dataset.key as keyof Settings;
    checkbox.checked = getSettings()[key];
    checkbox.addEventListener('change', () => {
      updateSettings({ [key]: checkbox.checked });
    });
  });

  wrapper.querySelector('.settings__toggle')?.addEventListener('click', () => {
    panel.classList.toggle('hidden');
  });

  wrapper.querySelector('.settings__close')?.addEventListener('click', () => {
    panel.classList.add('hidden');
  });
};
