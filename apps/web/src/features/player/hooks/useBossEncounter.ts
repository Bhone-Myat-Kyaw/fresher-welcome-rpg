import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import type Phaser from "phaser";
import {
  enterBossEncounter,
  getProgression,
  quitBossEncounter,
  retryBossEncounter,
  winBossEncounter,
  type InventoryItemDto,
  type ProgressionResponse,
} from "@/shared/api/endpoints";
import { getApiErrorMessage, isSessionExpiredError } from "@/shared/api/client";
import type {
  BossGateConfig,
  GameBridge,
  MapSpawnInput,
} from "@/game/bridge/gameBridge";
import type { GameSceneInitData } from "@/game/scenes/Game";
import type { GameOverPayload } from "@/game/types";
import {
  BOSS_SCENE_KEY,
  INITIAL_MAP_KEY,
} from "../constants";
import type {
  ActiveEncounter,
  EncounterStatus,
  PlayerView,
} from "../types";

type EncounterState = ActiveEncounter & { status: EncounterStatus };

export interface UseBossEncounterOptions {
  bridge: GameBridge;
  sessionId: string;
  progression: ProgressionResponse;
  mapSpawns: MapSpawnInput[];
  bossGate: BossGateConfig | undefined;
  scoreTotal: number;
  setScoreTotal: (score: number) => void;
  setInventory: Dispatch<SetStateAction<InventoryItemDto[]>>;
}

export interface UseBossEncounterResult {
  view: PlayerView;
  encounter: EncounterState | null;
  bossError: string | null;
  handleGameReady: (game: Phaser.Game) => void;
  handleBossVictory: (payload: GameOverPayload) => void;
  handleBossDefeat: () => void;
  handleBossRetry: () => void;
  handleBossExit: () => void;
}

export function useBossEncounter({
  bridge,
  sessionId,
  progression,
  mapSpawns,
  bossGate,
  scoreTotal,
  setScoreTotal,
  setInventory,
}: UseBossEncounterOptions): UseBossEncounterResult {
  const [encounter, setEncounter] = useState<EncounterState | null>(null);
  const [bossError, setBossError] = useState<string | null>(null);

  const gameRef = useRef<Phaser.Game | null>(null);
  const winSubmittedRef = useRef(false);
  const enteringBossRef = useRef(false);

  const returnToWorld = useCallback(() => {
    const game = gameRef.current;
    if (game && bossGate) {
      game.scene.stop(BOSS_SCENE_KEY);

      const initData: GameSceneInitData = {
        bridge,
        mapKey: INITIAL_MAP_KEY,
        spawn: { x: bossGate.x, y: bossGate.y + 24 },
        spawns: mapSpawns,
        collectedSpawnIds: progression.collectedSpawnIds,
        scoreTotal,
        bossGate,
        bossSceneKey: BOSS_SCENE_KEY,
      };

      game.scene.start("Game", initData);
    }

    setEncounter(null);
    winSubmittedRef.current = false;
  }, [bridge, mapSpawns, progression, bossGate, scoreTotal]);

  const handleGameReady = useCallback((game: Phaser.Game) => {
    gameRef.current = game;
  }, []);

  const handleBossVictory = useCallback(
    (payload: GameOverPayload) => {
      if (!encounter || encounter.status !== "IN_PROGRESS") return;
      if (winSubmittedRef.current) return;

      winSubmittedRef.current = true;
      const encounterId = encounter.id;

      void (async () => {
        try {
          const data = await winBossEncounter(
            encounterId,
            sessionId,
            payload.score,
          );

          setEncounter((current) =>
            current && current.id === encounterId
              ? { ...current, status: "WON" }
              : current,
          );
          setScoreTotal(data.scoreTotal);
        } catch (error) {
          if (!isSessionExpiredError(error)) {
            setBossError(
              getApiErrorMessage(error, "Could not complete boss fight."),
            );
          }
          winSubmittedRef.current = false;
        }
      })();
    },
    [encounter, sessionId, setScoreTotal],
  );

  const handleBossDefeat = useCallback(() => {

    setBossError(null);
  }, []);

  const handleBossRetry = useCallback(() => {
    if (!encounter) return;
    const encounterId = encounter.id;

    void (async () => {
      try {
        const data = await retryBossEncounter(encounterId, sessionId);
        setEncounter((current) =>
          current && current.id === encounterId
            ? {
                ...current,
                status: "IN_PROGRESS",
                attemptNumber: data.attemptNumber,
              }
            : current,
        );
      } catch (error) {
        if (!isSessionExpiredError(error)) {
          setBossError(getApiErrorMessage(error, "Could not retry boss fight."));
        }
      }
    })();
  }, [encounter, sessionId]);

  const handleBossExit = useCallback(() => {
    if (encounter && encounter.status === "IN_PROGRESS") {
      const encounterId = encounter.id;
      setEncounter((current) =>
        current && current.id === encounterId
          ? { ...current, status: "QUIT" }
          : current,
      );
      void quitBossEncounter(encounterId, sessionId).catch((error: unknown) => {
        if (!isSessionExpiredError(error)) {
          setBossError(
            getApiErrorMessage(error, "Could not leave boss fight."),
          );
        }
      });
    }

    returnToWorld();
  }, [encounter, sessionId, returnToWorld]);


  useEffect(() => {
    let cancelled = false;

    const unsubscribe = bridge.on("BOSS_GATE_TOUCHED", ({ bossId }) => {
      if (enteringBossRef.current) return;
      enteringBossRef.current = true;
      setBossError(null);

      void (async () => {
        try {
          const data = await enterBossEncounter({ sessionId, bossId });

          if (cancelled) return;
          enteringBossRef.current = false;

          const activeEncounter: EncounterState = {
            id: data.encounter.id,
            bossId: data.encounter.bossId,
            bossName: data.encounter.bossName,
            attemptNumber: data.encounter.attemptNumber,
            status: "IN_PROGRESS",
          };

          winSubmittedRef.current = false;
          setEncounter(activeEncounter);




          void getProgression(sessionId)
            .then((progressionData) => {
              if (!cancelled) setInventory(progressionData.inventory);
            })
            .catch((error: unknown) => {
              if (cancelled || isSessionExpiredError(error)) return;

              setInventory((prev) =>
                prev.filter(
                  (item) =>
                    !data.consumedItems.some(
                      (consumed) =>
                        consumed.itemDefinitionId === item.itemDefinitionId,
                    ),
                ),
              );
            });

          bridge.emit("START_BOSS_FIGHT", {
            encounterId: activeEncounter.id,
            bossId: activeEncounter.bossId,
            bossName: activeEncounter.bossName,
            attemptNumber: activeEncounter.attemptNumber,
          });
        } catch (error) {
          if (cancelled) return;
          enteringBossRef.current = false;
          if (!isSessionExpiredError(error)) {
            setBossError(
              getApiErrorMessage(error, "Could not enter boss fight."),
            );
          }

          bridge.emit("SET_INPUT_ENABLED", { enabled: true });
        }
      })();
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [bridge, sessionId, setInventory]);

  return {
    view: encounter ? "boss" : "world",
    encounter,
    bossError,
    handleGameReady,
    handleBossVictory,
    handleBossDefeat,
    handleBossRetry,
    handleBossExit,
  };
}
