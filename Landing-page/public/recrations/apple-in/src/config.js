export const PRODUCT_SLOTS = [
  { id: 'intro_macbooks', label: 'A · Floating Intro Laptops (3.55–6.64s)' },
  { id: 'sizes_macbooks', label: 'B · 15" & 13" Sizes (7.80–11.71s)' },
  { id: 'fashion_macbook', label: 'B2 · Display Sweep Laptop (13.00–14.85s)' },
  { id: 'fan_macbooks', label: 'B3 · 4-Color Fan Laptops (16.65–19.00s)' },
  { id: 'm3_chip', label: 'C · M3 Chip Visual (20.09–21.39s)' },
  { id: 'apps_game', label: 'D · Gaming Screen (23.06–23.86s)' },
  { id: 'apps_jazz', label: 'D2 · Editorial Screen (23.86–25.30s)' },
  { id: 'battery_editor', label: 'D3 · Video Editor Sweep (26.20–29.50s)' },
  { id: 'camera_notch', label: 'E · Camera Notch (30.88–32.63s)' },
  { id: 'facetime_call', label: 'E2 · FaceTime Call (34.17–35.34s)' },
  { id: 'spatial_audio', label: 'E3 · Spatial Audio Laptop (37.07–39.26s)' },
  { id: 'ports_tb', label: 'F · Thunderbolt Ports (40.14–41.86s)' },
  { id: 'ports_jack', label: 'F2 · Headphone Jack (41.52–43.28s)' },
  { id: 'ports_magsafe', label: 'F3 · MagSafe Snap-In (44.36–46.30s)' },
  { id: 'closing_kbd', label: 'G · Keyboard Macro (47.75–48.95s)' },
  { id: 'closing_macbooks', label: 'G2 · Closing Floating Laptops (48.95–51.45s)' },
];

export const DEFAULT_CONFIG = {
  theme: {
    panelBg: '#F6F6F6',
    gutterBg: '#CBCBCB',
    textColor: '#1D1D1F',
    accentStart: '#7AB8FF',
    accentMid: '#3E72FF',
    accentEnd: '#1145D4',
    bgType: 'none', // 'none' | 'image' | 'video'
    bgUrl: '',
    bgDimOpacity: 0.35,
    audioMode: 'preset', // 'preset' | 'custom' | 'mute'
    audioUrl: '',
  },
  texts: {
    intro1: 'MacBook Air',
    intro2: '*Lean.*',
    intro3: '*Mean.*',
    intro4: '*M3* *machine.*',
    sizes: 'Two *perfect* sizes',
    retina: 'Brilliant *Liquid* *Retina* display',
    color: 'Amazing *color* and *detail*',
    supercharged: '*Supercharged* *by*',
    apps: 'Apps run *lightning* *fast*',
    batPrefix: 'Up to',
    batStart: 14,
    batEnd: 18,
    batSuffix: 'hours battery life',
    batFootnote: 'Battery life varies by use and configuration.',
    advCamera: '*Advanced* camera',
    andSound: '*and* *sound*',
    facetime: '1080p *FaceTime* HD camera',
    spatial: 'Immersive sound with *Spatial* *Audio*',
    connections: '*Fast,* *easy* *connections*',
    thunderbolt: 'Two *Thunderbolt* ports',
    headphone: '*Headphone* jack',
    magsafe: '*MagSafe* charging',
    closingBrand: 'MacBook Air',
    showEndLogo: true,
    customLogoUrl: '',
  },
  products: Object.fromEntries(
    PRODUCT_SLOTS.map((s) => [s.id, { mode: 'preset', url: '' }])
  ),
};

export function mergeConfig(partial = {}) {
  return {
    theme: { ...DEFAULT_CONFIG.theme, ...(partial.theme || {}) },
    texts: { ...DEFAULT_CONFIG.texts, ...(partial.texts || {}) },
    products: {
      ...DEFAULT_CONFIG.products,
      ...Object.fromEntries(
        Object.entries(partial.products || {}).map(([k, v]) => [k, { mode: 'preset', url: '', ...(v || {}) }])
      ),
    },
  };
}
