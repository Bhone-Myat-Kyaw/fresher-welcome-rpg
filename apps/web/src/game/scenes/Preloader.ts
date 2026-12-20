import { Scene } from "phaser";
import type { GameSceneInitData } from "./Game";

export class Preloader extends Scene {
  private initData!: GameSceneInitData;

  constructor() {
    super("Preloader");
  }

  init(data: GameSceneInitData) {
    this.initData = data;
  }

  preload() {

    this.load.tilemapTiledJSON(
      "beginning-fields",
      "assets/maps/Beginning Fields.json",
    );


    this.load.image("tiles-ground", "assets/tilesets/Tileset_Ground.png");
    this.load.image("tiles-road", "assets/tilesets/Tileset_Road.png");
    this.load.image("tiles-water", "assets/tilesets/Tileset_Water.png");
    this.load.image("tiles-rockslope", "assets/tilesets/Tileset_RockSlope.png");
    this.load.image("tiles-shadow", "assets/tilesets/Tileset_Shadow.png");
    this.load.image("tiles-flowers-red", "assets/tilesets/Flowers_Red.png");
    this.load.image("tiles-flowers-white", "assets/tilesets/Flowers_White.png");

    this.load.image("hero-idle-img", "assets/sprites/Character_Idle.png");

    this.load.image("hero-walk-img", "assets/sprites/Character_Walk.png");

    const objectImages = [

      "House_Hay_1",
      "House_Hay_2",
      "House_Hay_3",
      "House_Hay_4_Purple",

      "Bush_Emerald_1",
      "Bush_Emerald_2",
      "Bush_Emerald_3",
      "Bush_Emerald_4",
      "Bush_Emerald_5",
      "Bush_Emerald_6",
      "Bush_Emerald_7",
      "Tree_Emerald_1",
      "Tree_Emerald_2",
      "Tree_Emerald_3",
      "Tree_Emerald_4",

      "Banner_Stick_1_Purple",
      "Bench_1",
      "Bench_3",
      "BulletinBoard_1",
      "Chopped_Tree_1",
      "Crate_Large_Empty",
      "Crate_Medium_Closed",
      "Crate_Water_1",
      "HayStack_2",
      "LampPost_3",
      "Plant_2",
      "Sack_3",
      "Table_Medium_1",

      "Rock_Brown_1",
      "Rock_Brown_2",
      "Rock_Brown_4",
      "Rock_Brown_6",
      "Rock_Brown_9",


      "Barrel_Small_Empty",

      "Sign_1",
    ];

    objectImages.forEach((name) => {
      this.load.image(name, `assets/objects/${name}.png`);
    });

    this.load.spritesheet("campfire", "assets/objects/Animation_Campfire.png", {
      frameWidth: 16,
      frameHeight: 16,
    });
  }

  create() {

    this.scene.start("Game", this.initData);
  }
}























