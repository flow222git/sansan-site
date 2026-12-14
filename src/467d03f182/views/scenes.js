// 展覽插畫與輪替主圖、館藏分開。清單載入失敗時，展覽仍有原封面。
const exhibits = {
  'a-cup-of-tea': 'scene-tea',
  'moon-in-water': 'scene-moon',
  'mountain-again': 'scene-mountain',
  'listening-to-rain': 'scene-rain',
  'beauty-of-the-worn': 'scene-bowl',
};
let catalog;
export async function scene(ctx, id) {
  if (!id) return null;
  catalog ??= ctx.fetchJson('assets/scenes/manifest.json').catch(() => null);
  return (await catalog)?.assets?.find((a) => a.id === id);
}

export async function coverFor(ctx, path) {
  return (await scene(ctx, exhibits[path.id])) ?? ctx.repo.asset(path.exhibit.cover);
}

// 縮圖與原圖構圖相同，瀏覽器按實際欄寬與像素密度選擇。細看時一律開原圖。
export function sources(asset, sizes) {
  return asset?.preview ? { srcset: `${asset.preview} 576w, ${asset.file} 1344w`, sizes } : {};
}
