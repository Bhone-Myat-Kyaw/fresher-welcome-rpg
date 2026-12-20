import { useEffect, useRef } from "react";
import * as Phaser from "phaser";
import { Preloader } from "../scenes/Preloader";
import { Game, type GameSceneInitData } from "../scenes/Game";
import { BossRoomScene } from "../scenes/BossRoomScene";
import type { GameBridge as BossGameBridge } from "../types";

export interface PhaserGameProps {
  initData: GameSceneInitData;

  bossBridge: BossGameBridge;

  onGameReady?: (game: Phaser.Game) => void;
}

export function PhaserGame({
  initData,
  bossBridge,
  onGameReady,
}: PhaserGameProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const initialDataRef = useRef<GameSceneInitData>(initData);
  const bossBridgeRef = useRef(bossBridge);
  const onGameReadyRef = useRef(onGameReady);

  useEffect(() => {
    onGameReadyRef.current = onGameReady;
  }, [onGameReady]);

  useEffect(() => {
    const parentEl = containerRef.current;
    if (!parentEl) return;

    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      parent: parentEl,
      width: 960,
      height: 540,
      pixelArt: true,
      backgroundColor: "#1a1a2e",
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      physics: {
        default: "arcade",
        arcade: {
          gravity: { x: 0, y: 0 },
          debug: false,
        },
      },

      scene: [],
    };

    const game = new Phaser.Game(config);
    game.scene.add("Preloader", Preloader, false);
    game.scene.add("Game", Game, false);
    game.scene.add("BossRoomScene", new BossRoomScene(bossBridgeRef.current), false);
    game.scene.start("Preloader", initialDataRef.current);
    onGameReadyRef.current?.(game);

    if (import.meta.env.DEV) {
      window.__campusGame = game;
    }

    return () => {
      if (import.meta.env.DEV) {
        delete window.__campusGame;
      }
      game.destroy(true);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      style={{
        width: "100vw",
        height: "100vh",
        overflow: "hidden",
        backgroundColor: "#1a1a2e",
      }}
    />
  );
}
