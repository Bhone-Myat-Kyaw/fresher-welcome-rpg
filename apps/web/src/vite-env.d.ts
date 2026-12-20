/// <reference types="vite/client" />

import type Phaser from "phaser";
import type { GameBridge } from "./game/types";

declare global {
  interface Window {
    __nightborne?: { game: Phaser.Game; bridge: GameBridge };
    __campusGame?: Phaser.Game;
  }
}
