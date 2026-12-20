import { Scene } from "phaser";
import * as Phaser from "phaser";
import type {
  BossGateConfig,
  GameBridge,
  MapSpawnInput,
  SpawnItemType,
} from "../bridge/gameBridge";

export interface GameSceneInitData {
  bridge: GameBridge;
  mapKey?: string;
  spawn?: { x: number; y: number };
  spawns?: MapSpawnInput[];
  collectedSpawnIds?: string[];

  scoreTotal?: number;
  bossGate?: BossGateConfig;
  bossSceneKey?: string; 
}

interface SpawnNode {
  itemSpawnId: string;
  itemType: SpawnItemType;
  hint: string;
  detectZone: Phaser.GameObjects.Zone; 
  searchZone: Phaser.GameObjects.Zone; 
  isPending: boolean;
}

export class Game extends Scene {
  private bridge!: GameBridge;
  private currentMapKey = "beginning-fields";
  private spawnX = 320;
  private spawnY = 240;
  private initialSpawns: MapSpawnInput[] = [];
  private collectedIds = new Set<string>();


  private scoreTotal = 0;
  private bossSceneKey = "BossRoomScene";
  private bossGateConfig: BossGateConfig | null = null;
  private bossGateZone?: Phaser.GameObjects.Zone;
  private bossGateLabel?: Phaser.GameObjects.Text;
  private bossGatePortal?: Phaser.GameObjects.Arc;
  private bossEntryPending = false;

  private player!: Phaser.Physics.Arcade.Sprite;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private interactKey!: Phaser.Input.Keyboard.Key;
  private facing: "down" | "up" | "left" | "right" = "down";
  private inputEnabled = true;


  private spawnNodes = new Map<string, SpawnNode>();
  private nearAlertText!: Phaser.GameObjects.Text;
  private promptText!: Phaser.GameObjects.Text;
  private bridgeUnsubscribers: Array<() => void> = [];

  constructor() {
    super("Game");
  }

  init(data: GameSceneInitData) {
    this.bridge = data.bridge;
    if (data.mapKey) this.currentMapKey = data.mapKey;
    if (data.spawn) {
      this.spawnX = data.spawn.x;
      this.spawnY = data.spawn.y;
    }
    this.initialSpawns = data.spawns ?? [];
    this.collectedIds = new Set(data.collectedSpawnIds ?? []);
    this.scoreTotal = data.scoreTotal ?? 0;
    this.bossGateConfig = data.bossGate ?? null;
    if (data.bossSceneKey) this.bossSceneKey = data.bossSceneKey;
    this.bossEntryPending = false;
    this.inputEnabled = true;
  }

  create() {




    const map = this.make.tilemap({ key: "beginning-fields" });






    const groundTiles = map.addTilesetImage("Tileset_Ground", "tiles-ground")!;
    const roadTiles = map.addTilesetImage("Road", "tiles-road")!;
    const waterTiles = map.addTilesetImage("Tileset_Water", "tiles-water")!;
    const rockSlopeTiles = map.addTilesetImage(
      "Tileset_RockSlope",
      "tiles-rockslope",
    )!;
    const shadowTiles = map.addTilesetImage("Tileset_Shadow", "tiles-shadow")!;
    const redFlowerTiles = map.addTilesetImage(
      "Animation_Flowers_Red",
      "tiles-flowers-red",
    )!;
    const whiteFlowerTiles = map.addTilesetImage(
      "Animation_Flowers_White",
      "tiles-flowers-white",
    )!;


    map.createLayer("Ground", groundTiles, 0, 0);
    map.createLayer("Flowers", [redFlowerTiles, whiteFlowerTiles], 0, 0);
    map.createLayer("Road", roadTiles, 0, 0);



    const shadowLayer = map.createLayer("Shadows/Shadows", shadowTiles, 0, 0);
    shadowLayer?.setAlpha(0.25);

    const rockSlopesLayer = map.createLayer(
      "RockSlopes_Auto",
      rockSlopeTiles,
      0,
      0,
    )!;
    const waterLayer = map.createLayer("Water", waterTiles, 0, 0)!;



    rockSlopesLayer.setCollisionFromCollisionGroup();

    waterLayer.setCollisionByExclusion([-1]);



    const obstacles = this.spawnMapObjects(map);





    const idleTex = this.textures.get("hero-idle-img").getSourceImage();
    const walkTex = this.textures.get("hero-walk-img").getSourceImage();
    const frameW = Math.floor(idleTex.width / 4);
    const frameH = Math.floor(idleTex.height / 4);


    if (!this.textures.exists("hero-idle")) {
      this.textures.addSpriteSheet("hero-idle", idleTex as HTMLImageElement, {
        frameWidth: frameW,
        frameHeight: frameH,
      });
    }

    if (!this.textures.exists("hero-walk")) {
      this.textures.addSpriteSheet("hero-walk", walkTex as HTMLImageElement, {
        frameWidth: Math.floor(walkTex.width / 4),
        frameHeight: Math.floor(walkTex.height / 4),
      });
    }


    this.createPlayerAnimations();


    this.player = this.physics.add.sprite(
      this.spawnX,
      this.spawnY,
      "hero-idle",
      12,
    ); 
    this.player.setCollideWorldBounds(true);


    this.player.body?.setSize(12, 10);
    this.player.body?.setOffset((frameW - 12) / 2, frameH - 14); 


    this.physics.add.collider(this.player, rockSlopesLayer);
    this.physics.add.collider(this.player, waterLayer);
    this.physics.add.collider(this.player, obstacles);





    this.physics.world.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
    this.cameras.main.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
    this.cameras.main.startFollow(this.player, true);

    this.cameras.main.setZoom(2);
    this.cameras.main.fadeIn(300, 0, 0, 0);

    this.cursors = this.input.keyboard!.createCursorKeys();
    this.interactKey = this.input.keyboard!.addKey(
      Phaser.Input.Keyboard.KeyCodes.SPACE,
    );





    this.createPromptUi();
    this.renderBackendSpawns(this.initialSpawns);
    if (this.bossGateConfig) {
      this.createBossGate(this.bossGateConfig);
    }





    this.registerBridgeListeners();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.bridgeUnsubscribers.forEach((unsub) => unsub());
      this.bridgeUnsubscribers = [];
    });
  }

  private createBossGate(gate: BossGateConfig) {

    this.bossGatePortal = this.add
      .circle(gate.x, gate.y, 14, 0x8b5cf6, 0.35)
      .setStrokeStyle(2, 0xc4b5fd)
      .setDepth(5);

    this.tweens.add({
      targets: this.bossGatePortal,
      scaleX: 1.15,
      scaleY: 1.15,
      alpha: 0.65,
      duration: 900,
      yoyo: true,
      repeat: -1,
    });


    this.bossGateZone = this.add.zone(gate.x, gate.y, 32, 32);
    this.physics.add.existing(this.bossGateZone, true);


    this.bossGateLabel = this.add
      .text(gate.x, gate.y - 20, "", {
        fontFamily: "monospace",
        fontSize: "9px",
        backgroundColor: "#111122dd",
        padding: { x: 4, y: 2 },
      })
      .setOrigin(0.5, 1)
      .setDepth(1200);

    this.refreshBossGateAppearance();
  }

  private refreshBossGateAppearance() {
    if (!this.bossGateConfig || !this.bossGateLabel || !this.bossGatePortal)
      return;

    const isUnlocked = this.scoreTotal >= this.bossGateConfig.minimumScore;
    if (isUnlocked) {
      this.bossGatePortal
        .setFillStyle(0xef4444, 0.45)
        .setStrokeStyle(2, 0xfca5a5);
      this.bossGateLabel
        .setText(`⚔ ${this.bossGateConfig.bossName} [OPEN]`)
        .setColor("#fca5a5");
    } else {
      this.bossGatePortal
        .setFillStyle(0x64748b, 0.3)
        .setStrokeStyle(2, 0x94a3b8);
      this.bossGateLabel
        .setText(
          `🔒 ${this.bossGateConfig.bossName} (${this.bossGateConfig.minimumScore} PTS)`,
        )
        .setColor("#cbd5e1");
    }
  }

  private createPromptUi() {

    this.nearAlertText = this.add
      .text(0, 0, "!", {
        fontFamily: "monospace",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#fde047", 

        padding: { x: 4, y: 1 },
        stroke: "#0f172a",
        strokeThickness: 4,
      })
      .setOrigin(0.5, 1)
      .setDepth(1500)
      .setVisible(false);




    const camera = this.cameras.main;
    const inverseZoom = 1 / camera.zoom;
    const promptScreenY = camera.height - 18;
    const promptY =
      camera.centerY + (promptScreenY - camera.centerY) * inverseZoom;


    this.promptText = this.add
      .text(camera.width / 2, promptY, "", {
        fontFamily: "monospace",
        fontSize: "11px",
        color: "#ffffff",
        backgroundColor: "rgba(15, 23, 42, 0.85)", 
        padding: { x: 8, y: 4 },
      })
      .setOrigin(0.5, 0) 
      .setScale(inverseZoom)
      .setScrollFactor(0)
      .setDepth(1500)
      .setVisible(false);
  }

  private renderBackendSpawns(spawns: MapSpawnInput[]) {

    this.spawnNodes.forEach((node) => {
      node.detectZone.destroy();
      node.searchZone.destroy();
    });
    this.spawnNodes.clear();

    spawns
      .filter(
        (s) =>
          s.mapKey === this.currentMapKey &&
          !s.isClaimed &&
          !this.collectedIds.has(s.itemSpawnId),
      )
      .forEach((spawn) => {


        const marker = this.add.circle(spawn.x, spawn.y, 12, 0xffd700, 0.8);
        marker.setDepth(10); 


        const detectZone = this.add.zone(spawn.x, spawn.y, 48, 48);
        this.physics.add.existing(detectZone, true);


        const searchZone = this.add.zone(spawn.x, spawn.y, 24, 24);
        this.physics.add.existing(searchZone, true);

        this.spawnNodes.set(spawn.itemSpawnId, {
          itemSpawnId: spawn.itemSpawnId,
          itemType: spawn.itemType,
          hint: spawn.hint,
          detectZone,
          searchZone,
          isPending: false,
        });
      });
  }

  private removeSpawnNode(itemSpawnId: string) {
    const node = this.spawnNodes.get(itemSpawnId);
    if (!node) return;

    node.detectZone.destroy();
    node.searchZone.destroy();
    this.spawnNodes.delete(itemSpawnId);
    this.collectedIds.add(itemSpawnId);
  }

  private registerBridgeListeners() {
    if (!this.bridge) return;

    const unsubRemove = this.bridge.on("SPAWN_REMOVED", ({ itemSpawnId }) => {
      this.removeSpawnNode(itemSpawnId);


      this.promptText.setVisible(false);
    });

    const unsubInput = this.bridge.on("SET_INPUT_ENABLED", ({ enabled }) => {
      this.inputEnabled = enabled;
      if (!enabled) {
        this.player.setVelocity(0);
        this.player.anims.play(`idle-${this.facing}`, true);
      }
      this.bossEntryPending = false;
    });

    const unsubScore = this.bridge.on("SCORE_UPDATED", ({ scoreTotal }) => {
      this.scoreTotal = scoreTotal;
      this.refreshBossGateAppearance();
    });


    const unsubBossStart = this.bridge.on("START_BOSS_FIGHT", (payload) => {
      this.inputEnabled = false;
      this.player.setVelocity(0);
      this.promptText.setVisible(false);
      this.nearAlertText.setVisible(false);

      this.cameras.main.fadeOut(400, 0, 0, 0);
      this.cameras.main.once(
        Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE,
        () => {
          this.scene.start(this.bossSceneKey, {
            bridge: this.bridge,
            ...payload,
          });
        },
      );
    });

    this.bridgeUnsubscribers.push(
      unsubRemove,
      unsubInput,
      unsubScore,
      unsubBossStart,
    );
  }

  private createPlayerAnimations() {

    const directions: Array<{
      key: "up" | "down" | "left" | "right";
      row: number;
    }> = [
      { key: "left", row: 0 },
      { key: "right", row: 1 },
      { key: "up", row: 2 },
      { key: "down", row: 3 },
    ];

    directions.forEach(({ key, row }) => {
      const startFrame = row * 4;
      const endFrame = startFrame + 3;

      if (this.anims.exists(`idle-${key}`)) this.anims.remove(`idle-${key}`);
      if (this.anims.exists(`walk-${key}`)) this.anims.remove(`walk-${key}`);

      this.anims.create({
        key: `idle-${key}`,
        frames: this.anims.generateFrameNumbers("hero-idle", {
          start: startFrame,
          end: endFrame,
        }),
        frameRate: 6,
        repeat: -1,
      });

      this.anims.create({
        key: `walk-${key}`,
        frames: this.anims.generateFrameNumbers("hero-walk", {
          start: startFrame,
          end: endFrame,
        }),
        frameRate: 10,
        repeat: -1,
      });
    });
  }

  update() {
    if (!this.inputEnabled) {
      this.nearAlertText.setVisible(false);
      this.promptText.setVisible(false);
      return;
    }


    const speed = 100;
    this.player.setVelocity(0);

    if (this.cursors.left.isDown) {
      this.player.setVelocityX(-speed);
      this.facing = "left";
    } else if (this.cursors.right.isDown) {
      this.player.setVelocityX(speed);
      this.facing = "right";
    }

    if (this.cursors.up.isDown) {
      this.player.setVelocityY(-speed);
      this.facing = "up";
    } else if (this.cursors.down.isDown) {
      this.player.setVelocityY(speed);
      this.facing = "down";
    }


    this.player.body?.velocity.normalize().scale(speed);

    const animKey =
      this.player.body!.velocity.length() > 0
        ? `walk-${this.facing}`
        : `idle-${this.facing}`;

    if (this.anims.exists(animKey)) {
      this.player.anims.play(animKey, true);
    }










    this.player.setDepth(this.player.body!.bottom);



    this.updateHiddenItemProximity();
  }

  private updateHiddenItemProximity() {
    let isNearAny = false;
    let activeSearchNode: SpawnNode | null = null;

    for (const node of this.spawnNodes.values()) {
      if (node.isPending) continue;

      if (this.physics.overlap(this.player, node.detectZone)) {
        isNearAny = true;
      }
      if (this.physics.overlap(this.player, node.searchZone)) {
        activeSearchNode = node;
      }
    }


    if (isNearAny) {
      this.nearAlertText
        .setPosition(this.player.x, this.player.body!.top - 28)
        .setVisible(true);
    } else {
      this.nearAlertText.setVisible(false);
    }


    if (activeSearchNode) {
      this.promptText
        .setText(`[SPACE] ${activeSearchNode.hint}`)
        .setVisible(true);

      if (Phaser.Input.Keyboard.JustDown(this.interactKey)) {
        activeSearchNode.isPending = true;
        this.promptText.setText("Searching...");
        this.bridge?.emit("ITEM_SEARCHED", {
          itemSpawnId: activeSearchNode.itemSpawnId,
          itemType: activeSearchNode.itemType,
        });
      }
    } else {

      if (
        this.bossGateConfig &&
        this.bossGateZone &&
        this.physics.overlap(this.player, this.bossGateZone)
      ) {
        const isUnlocked = this.scoreTotal >= this.bossGateConfig.minimumScore;

        if (!isUnlocked) {
          const needed = this.bossGateConfig.minimumScore - this.scoreTotal;
          this.promptText
            .setText(
              `Locked — Earn ${needed} more PTS to challenge ${this.bossGateConfig.bossName}`,
            )
            .setVisible(true);
          return;
        }

        if (this.bossEntryPending) {
          this.promptText.setText("Entering Boss Arena...").setVisible(true);
          return;
        }

        this.promptText
          .setText(`[SPACE] Enter ${this.bossGateConfig.bossName} Arena`)
          .setVisible(true);

        if (Phaser.Input.Keyboard.JustDown(this.interactKey)) {
          this.bossEntryPending = true;
          this.bridge?.emit("BOSS_GATE_TOUCHED", {
            bossId: this.bossGateConfig.bossId,
          });
        }
        return;
      }
      this.promptText.setVisible(false);
    }
  }

  private spawnMapObjects(map: Phaser.Tilemaps.Tilemap) {

    const gidToTexture: Record<number, { key: string; frame?: number }> = {
      477: { key: "House_Hay_1" },
      478: { key: "House_Hay_2" },
      479: { key: "House_Hay_3" },
      480: { key: "House_Hay_4_Purple" },
      484: { key: "Bench_1" },
      485: { key: "Bench_3" },
      486: { key: "BulletinBoard_1" },
      487: { key: "Chopped_Tree_1" },
      488: { key: "Crate_Large_Empty" },
      489: { key: "Crate_Medium_Closed" },
      490: { key: "LampPost_3" },
      491: { key: "Plant_2" },
      492: { key: "Sack_3" },
      493: { key: "Sign_1" },
      495: { key: "Banner_Stick_1_Purple" },
      496: { key: "Crate_Water_1" },
      498: { key: "HayStack_2" },
      499: { key: "Barrel_Small_Empty" },
      501: { key: "Table_Medium_1" },
      502: { key: "Rock_Brown_1" },
      503: { key: "Rock_Brown_2" },
      504: { key: "Rock_Brown_4" },
      505: { key: "Rock_Brown_6" },
      506: { key: "Rock_Brown_9" },
      507: { key: "Bush_Emerald_1" },
      508: { key: "Bush_Emerald_2" },
      509: { key: "Bush_Emerald_3" },
      510: { key: "Bush_Emerald_4" },
      511: { key: "Bush_Emerald_5" },
      512: { key: "Bush_Emerald_6" },
      513: { key: "Bush_Emerald_7" },
      514: { key: "Tree_Emerald_1" },
      515: { key: "Tree_Emerald_2" },
      516: { key: "Tree_Emerald_3" },
      517: { key: "Tree_Emerald_4" },
      5770: { key: "campfire", frame: 0 },
      5771: { key: "campfire", frame: 1 },
      5786: { key: "campfire", frame: 16 },
      5787: { key: "campfire", frame: 17 },
    };


    const obstacles = this.physics.add.staticGroup();
    const objectLayer = map.getObjectLayer("Object Layer 1");
    objectLayer?.objects.forEach((obj) => {
      if (!obj.gid || obj.x === undefined || obj.y === undefined) return;
      const asset = gidToTexture[obj.gid];
      if (!asset) return;
      const width = obj.width ?? 16;
      const height = obj.height ?? 16;


      const centerX = obj.x + width / 2;
      const centerY = obj.y - height / 2;
      const sprite = obstacles.create(
        centerX,
        centerY,
        asset.key,
        asset.frame,
      ) as Phaser.Physics.Arcade.Sprite;
      sprite.setDisplaySize(width, height);


      sprite.setDepth(obj.y);


      const body = sprite.body as Phaser.Physics.Arcade.StaticBody;
      const hitboxHeight = Math.min(height * 0.45, 48);
      const hitboxWidth = width * 0.75;
      body.setSize(hitboxWidth, hitboxHeight);
      body.setOffset((width - hitboxWidth) / 2, height - hitboxHeight);
    });
    return obstacles;
  }
}
