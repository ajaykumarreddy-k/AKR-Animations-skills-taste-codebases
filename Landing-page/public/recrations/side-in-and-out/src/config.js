export const DEFAULT_CONFIG = {
  repeatCycles: 2,
  bgType: 'none', // 'none' | 'image' | 'video'
  bgUrl: '',
  bgDimOpacity: 0.35,
  audioMode: 'preset', // 'preset' | 'custom' | 'mute'
  audioUrl: '',
  beats: [
    {
      text: 'CONCEPTZILLA',
      prefix: '',
      suffix: '',
      bgColor: '#000000',
      fontColor: '#CFFD00',
      fontFamily: 'BebasNeue',
      transition: 'fold',
      duration: 0.62,
    },
    {
      text: 'CONCEPT',
      prefix: '',
      suffix: '',
      bgColor: '#FFFFFF',
      fontColor: '#000000',
      fontFamily: 'BebasNeue',
      transition: 'rtl',
      duration: 0.94,
    },
    {
      text: 'CONCEPT',
      prefix: 'A',
      suffix: 'IS AN IDEA',
      bgColor: '#FFFFFF',
      fontColor: '#000000',
      fontFamily: 'BebasNeue',
      transition: 'word-reveal',
      duration: 1.04,
    },
    {
      text: 'WRAPPED',
      prefix: '',
      suffix: '',
      bgColor: '#000000',
      fontColor: '#FFFFFF',
      fontFamily: 'SixCaps',
      transition: 'top-down',
      duration: 0.76,
    },
    {
      text: 'IN',
      prefix: '',
      suffix: '',
      bgColor: '#FFFFFF',
      fontColor: '#000000',
      fontFamily: 'SixCaps',
      transition: 'ltr',
      duration: 0.90,
    },
    {
      text: 'DESIGN',
      prefix: 'A',
      suffix: '',
      bgColor: '#000000',
      fontColor: '#FFFFFF',
      fontFamily: 'SixCaps',
      transition: 'top-down',
      duration: 0.94,
    },
  ],
};

export function mergeConfig(partial = {}) {
  return {
    ...DEFAULT_CONFIG,
    ...partial,
    beats: Array.isArray(partial.beats) && partial.beats.length > 0
      ? partial.beats.map((b, i) => ({ ...DEFAULT_CONFIG.beats[i % DEFAULT_CONFIG.beats.length], ...b }))
      : DEFAULT_CONFIG.beats.map((b) => ({ ...b })),
  };
}
