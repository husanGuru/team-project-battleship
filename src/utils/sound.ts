import shotSrc from '../assets/sounds/shot.mp3';
import missSrc from '../assets/sounds/miss.mp3';
import killedSrc from '../assets/sounds/killed.mp3';
import musicSrc from '../assets/sounds/music.mp3';
import { getSettings, onSettingsChange } from './settings';

const sounds = {
  shot: shotSrc,
  miss: missSrc,
  killed: killedSrc,
};

export type SoundName = keyof typeof sounds;

export const playSound = (name: SoundName): void => {
  if (!getSettings().sounds) return;
  const audio = new Audio(sounds[name]);
  audio.volume = 0.5;
  audio.play().catch(() => {});
};

const music = new Audio(musicSrc);
music.loop = true;
music.volume = 0.3;
// музыка играет только во время игры
let isGameRunning = false;

export const startMusic = (): void => {
  isGameRunning = true;
  if (getSettings().music) music.play().catch(() => {});
};

export const stopMusic = (): void => {
  isGameRunning = false;
  music.pause();
};

onSettingsChange((settings) => {
  if (settings.music && isGameRunning) music.play().catch(() => {});
  else music.pause();
});
