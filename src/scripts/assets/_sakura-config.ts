export interface SakuraConfig {
  sakuraNum: number;
  limitTimes: number;
  size: { min: number; max: number };
  opacity: { min: number; max: number };
  speed: {
    horizontal: { min: number; max: number };
    vertical: { min: number; max: number };
    rotation: number;
    fadeSpeed: number;
  };
  zIndex: number;
}

export const SAKURA_CONFIG: SakuraConfig = {
  sakuraNum: 21,
  limitTimes: -1,
  size: { min: 0.5, max: 1.1 },
  opacity: { min: 0.3, max: 0.9 },
  speed: {
    horizontal: { min: -1.7, max: -1.2 },
    vertical: { min: 1.5, max: 2.2 },
    rotation: 0.03,
    fadeSpeed: 0.03,
  },
  zIndex: 100,
};
