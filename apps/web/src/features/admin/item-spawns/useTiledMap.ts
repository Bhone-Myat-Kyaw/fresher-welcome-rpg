import { useEffect, useState } from "react";

export type TiledMapRenderState =
  | { status: "idle" }
  | { status: "loading" }
  | {
      status: "ready";
      canvas: HTMLCanvasElement;
      width: number;
      height: number;
    }
  | { status: "error"; message: string };

export type UseTiledMapOptions = {


  tilesetBaseUrl?: string;

  collectionBaseUrl?: string;
};

type TiledTileset = {
  firstgid: number;
  name?: string;
  image?: string;
  imagewidth?: number;
  imageheight?: number;
  tilewidth: number;
  tileheight: number;
  columns?: number;
  spacing?: number;
  margin?: number;
  source?: string;
  tiles?: Array<{ id: number; image?: string }>;
};

type TiledObject = {
  id: number;
  gid?: number;
  x: number;
  y: number;
  width: number;
  height: number;
  visible?: boolean;
};
type TiledLayer = {
  name: string;
  type: string;
  data?: number[];
  visible?: boolean;
  opacity?: number;
  layers?: TiledLayer[];
  objects?: TiledObject[];
};
type TiledMap = {
  width: number;
  height: number;
  tilewidth: number;
  tileheight: number;
  tilesets: TiledTileset[];
  layers: TiledLayer[];
};

type LoadedAtlasTileset = {
  kind: "atlas";
  firstgid: number;
  tilewidth: number;
  tileheight: number;
  columns: number;
  spacing: number;
  margin: number;
  img: HTMLImageElement;
};
type LoadedCollectionTileset = {
  kind: "collection";
  firstgid: number;
  tilewidth: number;
  tileheight: number;
  images: Map<number, HTMLImageElement>;
};
type LoadedTileset = LoadedAtlasTileset | LoadedCollectionTileset;

type LoadResult =
  | {
      status: "ready";
      canvas: HTMLCanvasElement;
      width: number;
      height: number;
    }
  | { status: "error"; message: string };

export function useTiledMap(
  url: string | null,
  opts: UseTiledMapOptions = {},
): TiledMapRenderState {
  const [loaded, setLoaded] = useState<{
    url: string;
    result: LoadResult;
  } | null>(null);

  useEffect(() => {
    if (!url) return;
    let cancelled = false;

    (async () => {
      try {
        const res = await fetch(url);
        if (!res.ok)
          throw new Error(`HTTP ${res.status} while fetching ${url}`);
        const json = (await res.json()) as TiledMap;

        if (
          !json.width ||
          !json.height ||
          !json.tilewidth ||
          !json.tileheight
        ) {
          throw new Error("Tiled JSON is missing required fields.");
        }
        if (!json.tilesets || json.tilesets.length === 0) {
          throw new Error("Tiled JSON has no tilesets.");
        }

        const results = await Promise.allSettled(
          json.tilesets.map((ts) => loadTileset(ts, url, opts)),
        );
        if (cancelled) return;

        const loadedTilesets: LoadedTileset[] = [];
        const warnings: string[] = [];
        for (let i = 0; i < results.length; i++) {
          const r = results[i];
          if (r.status === "fulfilled") {
            loadedTilesets.push(r.value);
          } else {
            const ts = json.tilesets[i];
            warnings.push(
              `"${ts.name ?? "unnamed"}" (firstgid ${ts.firstgid}): ${
                r.reason instanceof Error ? r.reason.message : String(r.reason)
              }`,
            );
          }
        }
        if (warnings.length > 0) {
          console.warn(
            `[useTiledMap] ${warnings.length} tileset(s) failed:\n` +
              warnings.join("\n"),
          );
        }
        if (loadedTilesets.length === 0) {
          throw new Error(`All tilesets failed:\n${warnings.join("\n")}`);
        }

        const canvas = renderToCanvas(json, loadedTilesets);
        setLoaded({
          url,
          result: {
            status: "ready",
            canvas,
            width: json.width * json.tilewidth,
            height: json.height * json.tileheight,
          },
        });
      } catch (e) {
        if (cancelled) return;
        setLoaded({
          url,
          result: {
            status: "error",
            message: e instanceof Error ? e.message : String(e),
          },
        });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [url, opts.tilesetBaseUrl, opts.collectionBaseUrl]);

  if (!url) return { status: "idle" };
  if (!loaded || loaded.url !== url) return { status: "loading" };
  if (loaded.result.status === "error")
    return { status: "error", message: loaded.result.message };
  return {
    status: "ready",
    canvas: loaded.result.canvas,
    width: loaded.result.width,
    height: loaded.result.height,
  };
}

function basename(p: string): string {
  const slash = p.lastIndexOf("/");
  return slash === -1 ? p : p.slice(slash + 1);
}

function resolveImageUrl(
  rawPath: string,
  jsonUrl: string,
  baseUrl?: string,
): string {
  if (rawPath.startsWith("/") || /^https?:\/\//.test(rawPath)) return rawPath;
  if (baseUrl) {
    const base = baseUrl.endsWith("/") ? baseUrl : baseUrl + "/";
    return base + basename(rawPath);
  }

  const slash = jsonUrl.lastIndexOf("/");
  return slash === -1 ? rawPath : jsonUrl.slice(0, slash + 1) + rawPath;
}

async function loadTileset(
  ts: TiledTileset,
  mapUrl: string,
  opts: UseTiledMapOptions,
): Promise<LoadedTileset> {
  if (ts.source) {
    const externalUrl = resolveImageUrl(ts.source, mapUrl);
    const res = await fetch(externalUrl);
    if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${externalUrl}`);
    const external = (await res.json()) as TiledTileset;
    return loadTileset({ ...external, firstgid: ts.firstgid }, mapUrl, opts);
  }

  if (ts.image) {
    const imgUrl = resolveImageUrl(ts.image, mapUrl, opts.tilesetBaseUrl);
    const img = await loadImage(imgUrl);
    const columns =
      ts.columns ?? Math.floor((ts.imagewidth ?? img.width) / ts.tilewidth);
    return {
      kind: "atlas",
      firstgid: ts.firstgid,
      tilewidth: ts.tilewidth,
      tileheight: ts.tileheight,
      columns,
      spacing: ts.spacing ?? 0,
      margin: ts.margin ?? 0,
      img,
    };
  }

  if (ts.tiles && ts.tiles.some((t) => t.image)) {
    const pairs = await Promise.allSettled(
      ts.tiles
        .filter((t): t is typeof t & { image: string } => !!t.image)
        .map(async (tile) => {
          const imgUrl = resolveImageUrl(
            tile.image,
            mapUrl,
            opts.collectionBaseUrl,
          );
          const img = await loadImage(imgUrl);
          return { id: tile.id, img };
        }),
    );
    const images = new Map<number, HTMLImageElement>();
    const failed: string[] = [];
    for (const r of pairs) {
      if (r.status === "fulfilled") images.set(r.value.id, r.value.img);
      else
        failed.push(
          r.reason instanceof Error ? r.reason.message : String(r.reason),
        );
    }
    if (failed.length > 0) {
      console.warn(
        `[useTiledMap] "${ts.name}" had ${failed.length} failed tiles (e.g. ${failed[0]})`,
      );
    }
    if (images.size === 0)
      throw new Error(`No tile images loaded for "${ts.name}".`);
    return {
      kind: "collection",
      firstgid: ts.firstgid,
      tilewidth: ts.tilewidth,
      tileheight: ts.tileheight,
      images,
    };
  }

  throw new Error(
    `Unrecognized tileset "${ts.name ?? "unnamed"}". Keys: [${Object.keys(ts).join(", ")}]`,
  );
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${url}`));
    img.src = url;
  });
}

function renderToCanvas(
  map: TiledMap,
  tilesets: LoadedTileset[],
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = map.width * map.tilewidth;
  canvas.height = map.height * map.tileheight;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No 2D context.");
  ctx.imageSmoothingEnabled = false;
  const sorted = [...tilesets].sort((a, b) => b.firstgid - a.firstgid);
  renderLayers(ctx, map.layers, map, sorted, 1);
  return canvas;
}

function renderLayers(
  ctx: CanvasRenderingContext2D,
  layers: TiledLayer[],
  map: TiledMap,
  sorted: LoadedTileset[],
  inheritedAlpha: number,
): void {
  for (const layer of layers) {
    if (layer.visible === false) continue;
    const alpha = inheritedAlpha * (layer.opacity ?? 1);

    if (layer.type === "tilelayer" && layer.data) {
      ctx.save();
      ctx.globalAlpha = alpha;
      renderTileLayer(ctx, layer.data, map, sorted);
      ctx.restore();
    } else if (layer.type === "group") {
      renderLayers(ctx, layer.layers ?? [], map, sorted, alpha);
    } else if (layer.type === "objectgroup" && layer.objects) {
      ctx.save();
      ctx.globalAlpha = alpha;
      renderObjectLayer(ctx, layer.objects, sorted);
      ctx.restore();
    }
  }
}

function renderTileLayer(
  ctx: CanvasRenderingContext2D,
  data: number[],
  map: TiledMap,
  sorted: LoadedTileset[],
): void {
  for (let i = 0; i < data.length; i++) {
    const gid = data[i] & 0x1fffffff;
    if (gid === 0) continue;
    const ts = sorted.find((t) => gid >= t.firstgid);
    if (!ts) continue;
    drawTile(
      ctx,
      ts,
      gid - ts.firstgid,
      (i % map.width) * map.tilewidth,
      Math.floor(i / map.width) * map.tileheight,
      map.tilewidth,
      map.tileheight,
    );
  }
}

function renderObjectLayer(
  ctx: CanvasRenderingContext2D,
  objects: TiledObject[],
  sorted: LoadedTileset[],
): void {
  for (const obj of objects) {
    if (obj.visible === false || !obj.gid) continue;
    const gid = obj.gid & 0x1fffffff;
    const ts = sorted.find((t) => gid >= t.firstgid);
    if (!ts) continue;
    drawTile(ctx, ts, gid - ts.firstgid, obj.x, obj.y, obj.width, obj.height);
  }
}

function drawTile(
  ctx: CanvasRenderingContext2D,
  ts: LoadedTileset,
  localId: number,
  dstX: number,
  dstY: number,
  dstW: number,
  dstH: number,
): void {
  if (ts.kind === "atlas") {
    const srcX =
      (localId % ts.columns) * (ts.tilewidth + ts.spacing) + ts.margin;
    const srcY =
      Math.floor(localId / ts.columns) * (ts.tileheight + ts.spacing) +
      ts.margin;
    ctx.drawImage(
      ts.img,
      srcX,
      srcY,
      ts.tilewidth,
      ts.tileheight,
      dstX,
      dstY,
      dstW,
      dstH,
    );
  } else {
    const img = ts.images.get(localId);
    if (!img) return;
    ctx.drawImage(img, dstX, dstY, dstW, dstH);
  }
}
