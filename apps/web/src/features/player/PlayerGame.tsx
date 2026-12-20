import { useEffect, useMemo, useState } from "react";
import Phaser from "phaser";
import type {
  InventoryItemDto,
  ParticipantDto,
  SessionDto,
} from "@/shared/api/endpoints";
import { createGameBridge } from "@/game/bridge/gameBridge";
import { BossFightOverlay } from "@/game/ui/BossFightOverlay";
import { HudOverlay } from "@/game/ui/HudOverlay";
import { PhaserGame } from "@/game/ui/PhaserGame";
import type { GameBridge as BossGameBridge } from "@/game/types";
import { BOSS_SCENE_KEY, INITIAL_MAP_KEY, WORLD_SPAWN } from "./constants";
import { useBossEncounter } from "./hooks/useBossEncounter";
import type { WorldBootstrapData } from "./types";

interface PlayerGameProps {
  eventId: string;
  participant: ParticipantDto;
  session: SessionDto;
  world: WorldBootstrapData;
  heartbeatError: string | null;
}

export function PlayerGame({
  eventId,
  participant,
  session,
  world,
  heartbeatError,
}: PlayerGameProps) {
  const bridge = useMemo(() => createGameBridge(), []);
  const bossBridge = useMemo(
    () => new Phaser.Events.EventEmitter() as BossGameBridge,
    [],
  );

  const [scoreTotal, setScoreTotal] = useState(world.progression.scoreTotal);
  const [inventory, setInventory] = useState<InventoryItemDto[]>(
    world.progression.inventory,
  );


  useEffect(() => {
    return () => {
      bridge.clear();
    };
  }, [bridge]);


  useEffect(() => {
    bridge.emit("SCORE_UPDATED", { scoreTotal });
  }, [bridge, scoreTotal]);

  const boss = useBossEncounter({
    bridge,
    sessionId: session.id,
    progression: world.progression,
    mapSpawns: world.mapSpawns,
    bossGate: world.bossGate,
    scoreTotal,
    setScoreTotal,
    setInventory,
  });

  const isBossView = boss.view === "boss" && boss.encounter !== null;

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#1a1a2e]">
      <PhaserGame
        initData={{
          bridge,
          mapKey: INITIAL_MAP_KEY,
          spawn: { x: WORLD_SPAWN.x, y: WORLD_SPAWN.y },
          spawns: world.mapSpawns,
          collectedSpawnIds: world.progression.collectedSpawnIds,
          scoreTotal,
          bossGate: world.bossGate,
          bossSceneKey: BOSS_SCENE_KEY,
        }}
        bossBridge={bossBridge}
        onGameReady={boss.handleGameReady}
      />

      {!isBossView && (
        <HudOverlay
          bridge={bridge}
          eventId={eventId}
          participant={participant}
          session={session}
          scoreTotal={scoreTotal}
          inventory={inventory}
          onScoreChange={setScoreTotal}
          onInventoryChange={setInventory}
        />
      )}

      {heartbeatError && (
        <div className="pointer-events-none fixed inset-x-0 top-16 z-40 flex justify-center px-4 font-mono">
          <div className="border border-amber-400 bg-amber-950/95 text-amber-200 text-xs px-4 py-2 rounded shadow-lg">
            Connection issue: {heartbeatError} Retrying...
          </div>
        </div>
      )}

      {boss.bossError && (
        <div className="pointer-events-none fixed inset-x-0 bottom-6 z-40 flex justify-center px-4 font-mono">
          <div className="border border-red-400 bg-red-950/95 text-red-200 text-xs px-4 py-2 rounded shadow-lg">
            {boss.bossError}
          </div>
        </div>
      )}

      {isBossView && (
        <BossFightOverlay
          bridge={bossBridge}
          highScore={scoreTotal}
          onVictory={boss.handleBossVictory}
          onDefeat={boss.handleBossDefeat}
          onRetry={boss.handleBossRetry}
          onExit={boss.handleBossExit}
        />
      )}
    </main>
  );
}
