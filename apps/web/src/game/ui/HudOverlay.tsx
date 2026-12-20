import { useEffect, useState } from "react";
import {
  collectNormalItem,
  claimArtifact,
  subscribeToWorldEvents,
  type InventoryItemDto,
  type ParticipantDto,
  type SessionDto,
  type ArtifactClaimedSseEvent,
  getEventLeaderboard,
  type LeaderboardEntryDto,
} from "@/shared/api/endpoints";
import { ApiError } from "@/shared/api/ApiError";
import { getApiErrorMessage, isSessionExpiredError } from "@/shared/api/client";
import type { GameBridge } from "../bridge/gameBridge";

export interface HudOverlayProps {
  bridge: GameBridge;
  eventId: string;
  participant: ParticipantDto;
  session: SessionDto;
  scoreTotal: number;
  inventory: InventoryItemDto[];
  onScoreChange: (newScore: number) => void;
  onInventoryChange: (
    updater: (prev: InventoryItemDto[]) => InventoryItemDto[],
  ) => void;
}

interface DiscoveredItemModal {
  kind: "NORMAL" | "ARTIFACT";
  name: string;
  description: string;
  iconKey: string;
  pointsAwarded: number;
}

export function HudOverlay({
  bridge,
  eventId,
  participant,
  session,
  scoreTotal,
  inventory,
  onScoreChange,
  onInventoryChange,
}: HudOverlayProps) {
  const [discoveredItem, setDiscoveredItem] =
    useState<DiscoveredItemModal | null>(null);
  const [toastError, setToastError] = useState<string | null>(null);
  const [sseBanner, setSseBanner] = useState<ArtifactClaimedSseEvent | null>(
    null,
  );
  const [isInventoryOpen, setIsInventoryOpen] = useState(false);

  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(false);
  const [leaderboardEntries, setLeaderboardEntries] = useState<
    LeaderboardEntryDto[]
  >([]);
  const [isLeaderboardLoading, setIsLeaderboardLoading] = useState(false);


  useEffect(() => {
    const isModalOpen = Boolean(
      discoveredItem || isInventoryOpen || isLeaderboardOpen,
    );
    bridge.emit("SET_INPUT_ENABLED", { enabled: !isModalOpen });
  }, [bridge, discoveredItem, isInventoryOpen, isLeaderboardOpen]);


  useEffect(() => {
    const unsubscribe = bridge.on(
      "ITEM_SEARCHED",
      ({ itemSpawnId, itemType }) => {
        setToastError(null);

        void (async () => {
          if (itemType === "ARTIFACT") {
            try {
              const data = await claimArtifact({
                sessionId: session.id,
                itemSpawnId,
              });

              bridge.emit("SPAWN_REMOVED", { itemSpawnId });
              onScoreChange(data.scoreTotal);
              setDiscoveredItem({
                kind: "ARTIFACT",
                name: data.artifact.name,
                description: data.artifact.description,
                iconKey: data.artifact.iconKey,
                pointsAwarded: data.artifact.pointsAwarded,
              });
            } catch (error) {
              if (isSessionExpiredError(error)) return;
              setToastError(
                getApiErrorMessage(error, "Could not claim artifact."),
              );

              if (error instanceof ApiError && error.status === 409) {
                bridge.emit("SPAWN_REMOVED", { itemSpawnId });
              }
            }
            return;
          }


          try {
            const data = await collectNormalItem({
              sessionId: session.id,
              itemSpawnId,
            });

            bridge.emit("SPAWN_REMOVED", { itemSpawnId });
            onScoreChange(data.scoreTotal);

            onInventoryChange((prev) => {
              const existingIdx = prev.findIndex(
                (item) => item.itemDefinitionId === data.item.id,
              );
              if (existingIdx >= 0) {
                const updated = [...prev];
                const current = updated[existingIdx]!;
                updated[existingIdx] = {
                  ...current,
                  quantity: data.inventoryQuantity,
                };
                return updated;
              }
              return [
                ...prev,
                {
                  itemDefinitionId: data.item.id,
                  name: data.item.name,
                  description: data.item.description,
                  iconKey: data.item.iconKey,
                  quantity: data.inventoryQuantity,
                },
              ];
            });

            setDiscoveredItem({
              kind: "NORMAL",
              name: data.item.name,
              description: data.item.description,
              iconKey: data.item.iconKey,
              pointsAwarded: data.item.pointsAwarded,
            });
          } catch (error) {
            if (isSessionExpiredError(error)) return;
            setToastError(
              getApiErrorMessage(error, "Could not collect item."),
            );
            if (error instanceof ApiError && error.status === 409) {
              bridge.emit("SPAWN_REMOVED", { itemSpawnId });
            }
          }
        })();
      },
    );

    return unsubscribe;
  }, [bridge, session.id, onScoreChange, onInventoryChange]);


  useEffect(() => {
    let bannerTimer: number | undefined;

    const unsubscribe = subscribeToWorldEvents(eventId, {
      onArtifactClaimed: (payload) => {
        if (payload.itemSpawnId) {
          bridge.emit("SPAWN_REMOVED", { itemSpawnId: payload.itemSpawnId });
        }
        setSseBanner(payload);
        if (isLeaderboardOpen) {
          void getEventLeaderboard(eventId)
            .then((data) => setLeaderboardEntries(data.entries))
            .catch(() => undefined);
        }

        window.clearTimeout(bannerTimer);
        bannerTimer = window.setTimeout(() => {
          setSseBanner(null);
        }, 6000);
      },
    });

    return () => {
      window.clearTimeout(bannerTimer);
      unsubscribe();
    };
  }, [bridge, eventId]);


  useEffect(() => {
    if (!toastError) return;
    const id = window.setTimeout(() => setToastError(null), 3500);
    return () => window.clearTimeout(id);
  }, [toastError]);

  useEffect(() => {
    if (!isLeaderboardOpen) return;

    let cancelled = false;

    void getEventLeaderboard(eventId)
      .then((data) => {
        if (cancelled) return;
        setIsLeaderboardLoading(false);
        setLeaderboardEntries(data.entries);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setIsLeaderboardLoading(false);
        if (isSessionExpiredError(error)) return;
        setToastError(getApiErrorMessage(error, "Could not load rankings."));
      });

    return () => {
      cancelled = true;
    };
  }, [isLeaderboardOpen, eventId, scoreTotal]);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 font-mono text-slate-100">

      <div className="flex items-start justify-between gap-4">
        <div className="pointer-events-auto border-2 border-amber-400/80 bg-[#121224]/90 px-4 py-2 rounded shadow-lg">
          <div className="text-xs text-amber-300 font-bold">
            {participant.displayName}
          </div>
          <div className="text-sm text-white">
            SCORE:{" "}
            <span className="text-emerald-400 font-bold">{scoreTotal}</span> PTS
          </div>
        </div>


        {sseBanner && (
          <div className="border-2 border-purple-400 bg-purple-950/95 px-4 py-2 rounded shadow-xl text-center animate-bounce">
            <div className="text-xs font-bold text-purple-200">
              GLOBAL ARTIFACT CLAIMED!
            </div>
            <div className="text-xs text-white">
              <span className="text-amber-300 font-bold">
                {sseBanner.claimedByName}
              </span>{" "}
              found{" "}
              <span className="text-purple-200 font-bold">
                {sseBanner.artifactName}
              </span>
              ! ({sseBanner.remainingArtifacts} left)
            </div>
          </div>
        )}

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setIsInventoryOpen(false);
              if (!isLeaderboardOpen) setIsLeaderboardLoading(true);
              setIsLeaderboardOpen((prev) => !prev);
            }}
            className="border-2 border-amber-400/80 bg-[#121224]/90 hover:bg-[#1d1d3a] px-3 py-2 rounded text-xs font-bold text-amber-200 shadow-lg cursor-pointer"
          >
            RANKINGS
          </button>
          <button
            type="button"
            onClick={() => setIsInventoryOpen((prev) => !prev)}
            className="pointer-events-auto border-2 border-amber-400/80 bg-[#121224]/90 hover:bg-[#1d1d3a] px-3 py-2 rounded text-xs font-bold text-amber-200 shadow-lg cursor-pointer"
          >
            BAG ({inventory.reduce((sum, item) => sum + item.quantity, 0)})
          </button>
        </div>
      </div>


      {toastError && (
        <div className="self-center border border-red-400 bg-red-950/90 text-red-200 text-xs px-4 py-2 rounded shadow-lg">
          {toastError}
        </div>
      )}


      {discoveredItem && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-black/60 p-4">
          <div
            className={`w-full max-w-sm border-2 p-5 rounded shadow-2xl text-center space-y-3 ${
              discoveredItem.kind === "ARTIFACT"
                ? "border-purple-400 bg-[#19102e]"
                : "border-amber-400 bg-[#121224]"
            }`}
          >
            <div
              className={`text-xs font-bold tracking-widest uppercase ${
                discoveredItem.kind === "ARTIFACT"
                  ? "text-purple-300"
                  : "text-amber-300"
              }`}
            >
              {discoveredItem.kind === "ARTIFACT"
                ? "★ Global Artifact Claimed! ★"
                : "Hidden Item Discovered!"}
            </div>

            <div className="mx-auto w-16 h-16 border border-slate-700 bg-[#0b0b18] rounded flex items-center justify-center">
              <img
                src={`/assets/items/${discoveredItem.iconKey}.png`}
                alt={discoveredItem.name}
                className="w-12 h-12 object-contain"
                style={{ imageRendering: "pixelated" }}
              />
            </div>

            <h2 className="text-base font-bold text-white">
              {discoveredItem.name}
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              {discoveredItem.description}
            </p>

            <div className="text-sm font-bold text-emerald-400">
              +{discoveredItem.pointsAwarded} PTS
            </div>

            <button
              type="button"
              onClick={() => setDiscoveredItem(null)}
              className="w-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold py-2 rounded text-xs cursor-pointer"
            >
              Continue Exploring
            </button>
          </div>
        </div>
      )}


      {isInventoryOpen && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md border-2 border-amber-400 bg-[#121224] p-5 rounded shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-700 pb-2">
              <h2 className="text-sm font-bold text-amber-300">
                CAMPUS BACKPACK
              </h2>
              <button
                type="button"
                onClick={() => setIsInventoryOpen(false)}
                className="text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                [ESC / CLOSE]
              </button>
            </div>

            {inventory.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">
                Your bag is empty. Walk near suspicious spots and press SPACE!
              </p>
            ) : (
              <ul className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {inventory.map((item) => (
                  <li
                    key={item.itemDefinitionId}
                    className="flex items-center gap-3 border border-slate-700 bg-[#0b0b18] p-2.5 rounded"
                  >
                    <img
                      src={`/assets/items/${item.iconKey}.png`}
                      alt={item.name}
                      className="w-8 h-8 object-contain shrink-0"
                      style={{ imageRendering: "pixelated" }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-amber-200 truncate">
                        {item.name}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {item.description}
                      </div>
                    </div>
                    <div className="text-xs font-bold text-emerald-400 shrink-0">
                      ×{item.quantity}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {isLeaderboardOpen && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md border-2 border-amber-400 bg-[#121224] p-5 rounded shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-700 pb-2">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-amber-300">
                  CAMPUS LEADERBOARD
                </h2>
                <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              </div>
              <button
                type="button"
                onClick={() => setIsLeaderboardOpen(false)}
                className="text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                [CLOSE]
              </button>
            </div>

            {isLeaderboardLoading ? (
              <p className="text-xs text-slate-400 py-8 text-center">
                Loading campus rankings...
              </p>
            ) : leaderboardEntries.length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center">
                No scores recorded yet. Be the first to find an item!
              </p>
            ) : (
              <ul className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {leaderboardEntries.map((entry) => {
                  const isCurrentPlayer =
                    entry.participantId === participant.id;
                  const rankBadge =
                    entry.rank === 1
                      ? "text-amber-300"
                      : entry.rank === 2
                        ? "text-slate-200"
                        : entry.rank === 3
                          ? "text-amber-600"
                          : "text-slate-400";

                  return (
                    <li
                      key={entry.participantId}
                      className={`flex items-center justify-between gap-3 border p-2.5 rounded ${
                        isCurrentPlayer
                          ? "border-amber-400 bg-amber-950/30"
                          : "border-slate-700 bg-[#0b0b18]"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`text-xs font-bold w-6 shrink-0 ${rankBadge}`}
                        >
                          #{entry.rank}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">
                            {entry.displayName}{" "}
                            {isCurrentPlayer && (
                              <span className="text-[10px] text-amber-300">
                                (YOU)
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="text-xs font-bold text-emerald-400 shrink-0">
                        {entry.scoreTotal} PTS
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
