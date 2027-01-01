export interface SpriteRect {
  x: number;
  y: number;
  w: number;
  h: number;
  ox: number;
  oy: number;
}

export interface AtlasManifest {
  file: string;
  width: number;
  height: number;
  sprites: Record<string, SpriteRect>;
}

export interface PakManifest {
  tileWidth: number;
  tileHeight: number;
  elevationStep: number;
  atlases: {
    ground: AtlasManifest;
    ways: AtlasManifest;
    buildings: AtlasManifest;
    vehicles: AtlasManifest;
  };
}

export interface LoadedAtlas {
  image: HTMLImageElement;
  sprites: Record<string, SpriteRect>;
}

export interface Pak64Assets {
  ready: boolean;
  ground: LoadedAtlas;
  ways: LoadedAtlas;
  buildings: LoadedAtlas;
  vehicles: LoadedAtlas;
}

let cachedPromise: Promise<Pak64Assets> | null = null;
let cachedAssets: Pak64Assets | null = null;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

export function getLoadedPak64(): Pak64Assets | null {
  return cachedAssets;
}

function resolvePakUrl(relPath: string): string {
  const clean = relPath.replace(/^\.?\/+/, '');
  return `./${clean}`;
}

export function loadPak64Assets(): Promise<Pak64Assets> {
  if (cachedPromise) return cachedPromise;
  cachedPromise = (async () => {
    const res = await fetch(resolvePakUrl('pak64/manifest.json'));
    if (!res.ok) throw new Error(`Failed to load pak64/manifest.json: ${res.status}`);
    const manifest: PakManifest = await res.json();

    const [groundImg, waysImg, buildingsImg, vehiclesImg] = await Promise.all([
      loadImage(resolvePakUrl(manifest.atlases.ground.file)),
      loadImage(resolvePakUrl(manifest.atlases.ways.file)),
      loadImage(resolvePakUrl(manifest.atlases.buildings.file)),
      loadImage(resolvePakUrl(manifest.atlases.vehicles.file)),
    ]);

    cachedAssets = {
      ready: true,
      ground: { image: groundImg, sprites: manifest.atlases.ground.sprites },
      ways: { image: waysImg, sprites: manifest.atlases.ways.sprites },
      buildings: { image: buildingsImg, sprites: manifest.atlases.buildings.sprites },
      vehicles: { image: vehiclesImg, sprites: manifest.atlases.vehicles.sprites },
    };
    return cachedAssets;
  })();
  return cachedPromise;
}

export function drawPakSprite(
  ctx: CanvasRenderingContext2D,
  atlas: LoadedAtlas,
  key: string,
  tileCenterX: number,
  tileTopY: number,
  extraDx = 0,
  extraDy = 0
): boolean {
  const sp = atlas.sprites[key];
  if (!sp) return false;
  // In pak64, the 64x64 sprite box has its flat diamond top corner at (32, 32)
  const boxLeft = tileCenterX - 32 + extraDx;
  const boxTop = tileTopY - 32 + extraDy;
  ctx.drawImage(
    atlas.image,
    sp.x,
    sp.y,
    sp.w,
    sp.h,
    Math.round(boxLeft + sp.ox),
    Math.round(boxTop + sp.oy),
    sp.w,
    sp.h
  );
  return true;
}
