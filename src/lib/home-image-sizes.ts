/**
 * Measured intrinsic pixel dimensions (width, height) for homepage images under `public/`.
 * Keeps layout reserves accurate without changing rendered CSS sizing or `object-fit`.
 */
export const HOME_IMAGE_SIZES: Readonly<Record<string, readonly [width: number, height: number]>> = {
  "/wuling-art/yunlong-tingtian.svg": [941, 1672],
  "/wuling-art/songxia-qinggong-560.svg": [560, 995],
  "/wuling-art/mengdie-lianxin-560.svg": [560, 995],
  "/theme-skins/verdant-pavilion-art.webp": [1440, 1440],
  "/theme-skins/verdant-mist-art.webp": [1440, 1440],
  "/today/spirit-slip-song-mineral-v1.webp": [941, 1672],
  "/today/almanac-lotus-v1.webp": [528, 746],
  "/articles/list-thumbs/five-elements-as-movement.webp": [360, 360],
  "/home-tiles/quiz-who.webp": [828, 828],
  "/home-tiles/quiz-brand.webp": [215, 215],
  "/home-tiles/quiz-state.webp": [197, 197],
  "/home-tiles/sample-report.webp": [512, 512],
  "/home-tiles/serial-jiutian.webp": [1200, 545],
  "/home-tiles/my-reports.webp": [512, 512],
  "/home-tiles/daily-colors.webp": [213, 213],
  "/home-tiles/knowledge-basics.webp": [197, 197],
  "/home-tiles/guaili.webp": [512, 512],
  "/home-tiles/mythic-atlas.webp": [512, 512],
  "/home-tiles/about.webp": [512, 512],
  "/home-tiles/updates.webp": [512, 512],
  "/images/soul-chapters/zh/volume-1.webp": [941, 1672],
  "/theme-skins/moon-lotus-boat-art.webp": [941, 1672],
  "/art/zhaowu-koi-paper-v1.webp": [900, 1599],
  "/sky-universe/cosmic-nebula.webp": [1672, 941],
  "/bajinggong/01-hanhai-cangming.webp": [941, 1672],
  "/brand-ui/header-logo-g1-144.webp": [144, 144],
  "/brand-ui/header-logo-g1-288.webp": [288, 288],
  "/theme-skins/hero-dragon-flute.svg": [828, 354],
  "/theme-skins/dinghuo-star-isle.svg": [673, 900],
  "/theme-skins/hero-binghuo-cranes.svg": [748, 1000],
  "/theme-skins/hero-phoenix-nebula.svg": [748, 1000],
};

export function homeImageDimensions(src: string): { width: number; height: number } | undefined {
  const pair = HOME_IMAGE_SIZES[src];
  return pair ? { width: pair[0], height: pair[1] } : undefined;
}
