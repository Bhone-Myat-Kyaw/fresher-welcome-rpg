import { useEffect, useRef, useState } from "react";
import { cn } from "@/shared/lib/cn";
import { Spinner } from "@/shared/ui";
import { MAP_CONFIG } from "@/features/admin/item-spawns/mapConfig";
import { useTiledMap } from "@/features/admin/item-spawns/useTiledMap";

export type CoordinatePickerProps = {
  mapKey: string;
  x: number;
  y: number;
  onChange: (x: number, y: number) => void;
};

export function CoordinatePicker({
  mapKey,
  x,
  y,
  onChange,
}: CoordinatePickerProps) {
  const config = mapKey ? MAP_CONFIG[mapKey] : undefined;
  const tiled = useTiledMap(config?.tiledJsonUrl ?? null, {
    tilesetBaseUrl: config?.tilesetBaseUrl,
    collectionBaseUrl: config?.collectionBaseUrl,
  });

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [dragging, setDragging] = useState(false);


  useEffect(() => {
    const target = canvasRef.current;
    if (!target || tiled.status !== "ready") return;
    target.width = tiled.canvas.width;
    target.height = tiled.canvas.height;
    const ctx = target.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, target.width, target.height);
    ctx.drawImage(tiled.canvas, 0, 0);
  }, [tiled]);


  const dimensions = (() => {
    if (tiled.status === "ready")
      return { width: tiled.width, height: tiled.height };
    if (config?.width && config?.height)
      return { width: config.width, height: config.height };
    return null;
  })();


  if (!config) {
    return (
      <div className="border-2 border-dashed border-border p-3 text-xs text-muted-foreground">
        No map preview for{" "}
        <code className="font-mono">{mapKey || "(empty)"}</code>. Enter
        coordinates below, or add a{" "}
        <code className="font-mono">MAP_CONFIG</code> entry.
      </div>
    );
  }


  if (!dimensions && tiled.status !== "error") {
    return (
      <div className="flex h-64 items-center justify-center border-2 border-border bg-muted">
        <div className="flex flex-col items-center gap-2 text-xs text-muted-foreground">
          <Spinner size="md" />
          Loading map preview…
        </div>
      </div>
    );
  }


  if (!dimensions || tiled.status === "error") {
    return (
      <div className="border-2 border-dashed border-destructive p-3 text-xs text-destructive">
        Couldn&apos;t render map preview
        {tiled.status === "error" && `: ${tiled.message}`}. Enter coordinates
        below.
      </div>
    );
  }


  const W = dimensions.width;
  const H = dimensions.height;

  function eventToCoords(e: React.PointerEvent): { nx: number; ny: number } {
    const rect = containerRef.current!.getBoundingClientRect();
    const relX = e.clientX - rect.left;
    const relY = e.clientY - rect.top;
    return {
      nx: clamp(Math.round((relX / rect.width) * W), 0, W),
      ny: clamp(Math.round((relY / rect.height) * H), 0, H),
    };
  }

  function handleContainerPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    const { nx, ny } = eventToCoords(e);
    onChange(nx, ny);
  }

  function handleMarkerPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    e.stopPropagation();
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handleMarkerPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragging) return;
    const { nx, ny } = eventToCoords(e);
    onChange(nx, ny);
  }

  function handleMarkerPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragging) return;
    setDragging(false);
    e.currentTarget.releasePointerCapture(e.pointerId);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    const step = e.shiftKey ? 10 : 1;
    let handled = true;
    switch (e.key) {
      case "ArrowLeft":
        onChange(clamp(x - step, 0, W), y);
        break;
      case "ArrowRight":
        onChange(clamp(x + step, 0, W), y);
        break;
      case "ArrowUp":
        onChange(x, clamp(y - step, 0, H));
        break;
      case "ArrowDown":
        onChange(x, clamp(y + step, 0, H));
        break;
      default:
        handled = false;
    }
    if (handled) e.preventDefault();
  }

  return (
    <div>
      <div
        ref={containerRef}
        role="application"
        aria-label={`Map picker for ${config.displayName}`}
        className="relative w-full cursor-crosshair select-none overflow-hidden border-2 border-border bg-muted"
        style={{ aspectRatio: `${W} / ${H}` }}
        onPointerDown={handleContainerPointerDown}
      >
        {tiled.status === "ready" ? (
          <canvas
            ref={canvasRef}
            className="pointer-events-none absolute inset-0 h-full w-full"
            style={{ imageRendering: "pixelated" }}
          />
        ) : config.backgroundUrl ? (
          <img
            src={config.backgroundUrl}
            alt={config.displayName}
            className="pointer-events-none absolute inset-0 h-full w-full object-contain"
            style={{ imageRendering: "pixelated" }}
            draggable={false}
          />
        ) : (
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage:
                "linear-gradient(to right, color-mix(in srgb, var(--border) 40%, transparent) 1px, transparent 1px)," +
                "linear-gradient(to bottom, color-mix(in srgb, var(--border) 40%, transparent) 1px, transparent 1px)",
              backgroundSize: "10% 10%",
            }}
          />
        )}

        <div
          role="slider"
          tabIndex={0}
          aria-label="Spawn position marker"
          aria-valuenow={x}
          aria-valuemin={0}
          aria-valuemax={W}
          className={cn(
            "absolute h-5 w-5 cursor-grab border-2 border-background bg-primary shadow-pixel-sm",
            dragging && "cursor-grabbing",
          )}
          style={{
            left: `${(x / W) * 100}%`,
            top: `${(y / H) * 100}%`,
            transform: "translate(-50%, -50%)",
            touchAction: "none",
          }}
          onPointerDown={handleMarkerPointerDown}
          onPointerMove={handleMarkerPointerMove}
          onPointerUp={handleMarkerPointerUp}
          onPointerCancel={handleMarkerPointerUp}
          onKeyDown={handleKeyDown}
        />
      </div>

      <p className="mt-1 text-xs text-muted-foreground">
        Click to place · drag to reposition · arrow keys to nudge (Shift for
        10×) · map {W}×{H}
      </p>
    </div>
  );
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}
