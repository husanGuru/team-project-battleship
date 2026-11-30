import shotSrc from '../assets/sounds/shot.mp3';
import missSrc from '../assets/sounds/miss.mp3';
import killedSrc from '../assets/sounds/killed.mp3';

const sounds = {
  shot: shotSrc,
  miss: missSrc,
  killed: killedSrc,
};

export type SoundName = keyof typeof sounds;

export const playSound = (name: SoundName): void => {
  const audio = new Audio(sounds[name]);
  audio.volume = 0.5;
  audio.play().catch(() => {});
};
