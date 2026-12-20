import Phaser from "phaser";
import { Boss } from "../entities/Boss";
import { Player } from "../entities/Player";
import { createAnimations } from "../config/Animations";
import { asset } from "../asset";
import { SynthSound } from "../Sound";
import type {
  GameBridge,
  HudState,
  TouchActionId,
  TouchMovePayload,
} from "../types";
import {
  BOSS_CONFIG,
  BOSS_START,
  DEPTH,
  GAME_HEIGHT,
  GAME_WIDTH,
  GROUND_Y,
  PLAYER_CONFIG,
  PLAYER_START,
} from "../constants";

type ArcadeCallbackParam =
  | Phaser.Types.Physics.Arcade.GameObjectWithBody
  | Phaser.Physics.Arcade.Body
  | Phaser.Physics.Arcade.StaticBody
  | Phaser.Tilemaps.Tile;

function isGameObjectWithBody(
  obj: ArcadeCallbackParam,
): obj is Phaser.Types.Physics.Arcade.GameObjectWithBody {
  return obj instanceof Phaser.GameObjects.GameObject;
}

export class BossRoomScene extends Phaser.Scene {
  bridge: GameBridge;

  ground!: Phaser.GameObjects.Rectangle;
  player!: Player;
  boss!: Boss;
  soundFx!: SynthSound;

  playerProjectiles!: Phaser.Physics.Arcade.Group;
  bossProjectiles!: Phaser.Physics.Arcade.Group;

  fightStarted = false;
  controlsEnabled = false;
  gameOver = false;
  score = 0;
  combo = 0;
  maxCombo = 0;
  comboExpires = 0;
  fightTimeMs = 0;
  hudAccumulator = 0;
  perfectDodgeReady = 0;
  powerDeniedCount = 0;



  touchInput = { left: false, right: false };
  touchPresses: Record<TouchActionId, boolean> = {
    jump: false,
    slash: false,
    arcSlash: false,
    dash: false,
    power: false,
  };

  constructor(bridge?: GameBridge) {
    super("BossRoomScene");
    this.bridge = bridge ?? new Phaser.Events.EventEmitter();
  }

  preload(): void {
    const playerSheets: ReadonlyArray<readonly [string, string]> = [
      ["player-idle", "_Idle.png"],
      ["player-run", "_Run.png"],
      ["player-jump", "_Jump.png"],
      ["player-fall", "_JumpFallInbetween.png"],
      ["player-hit", "_Hit.png"],
      ["player-roll", "_Roll.png"],
      ["player-attack", "_Attack.png"],
      ["player-attack2", "_Attack2.png"],
      ["player-power", "_AttackComboNoMovement.png"],
      ["player-death", "_Death.png"],
    ];

    for (const [key, file] of playerSheets) {
      this.load.spritesheet(key, asset(`assets/player/${file}`), {
        frameWidth: 120,
        frameHeight: 80,
      });
    }

    this.load.spritesheet("boss", asset("assets/boss/NightBorne.png"), {
      frameWidth: 80,
      frameHeight: 80,
    });

    this.load.image("arena-bg", asset("assets/boss_fight_bg.jpg"));
  }

  create(): void {



    this.physics.world.gravity.y = PLAYER_CONFIG.gravity;

    createAnimations(this);
    this.createTextures();
    this.buildArena();

    this.physics.world.setBounds(55, 0, GAME_WIDTH - 110, GAME_HEIGHT);

    this.ground = this.add.rectangle(
      GAME_WIDTH / 2,
      GROUND_Y + 60,
      GAME_WIDTH,
      120,
      0x000000,
      0,
    );
    this.physics.add.existing(this.ground, true);

    this.playerProjectiles = this.physics.add.group({ allowGravity: false });
    this.bossProjectiles = this.physics.add.group({ allowGravity: false });

    this.player = new Player(this, PLAYER_START.x, PLAYER_START.y);
    this.boss = new Boss(this, BOSS_START.x, BOSS_START.y, this.player);

    this.physics.add.collider(this.player, this.ground);
    this.physics.add.collider(this.boss, this.ground);
    this.physics.add.overlap(
      this.player,
      this.boss,
      this.onBossTouch,
      undefined,
      this,
    );
    this.physics.add.overlap(
      this.boss,
      this.playerProjectiles,
      this.onPlayerProjectileHit,
      undefined,
      this,
    );
    this.physics.add.overlap(
      this.player,
      this.bossProjectiles,
      this.onBossProjectileHit,
      undefined,
      this,
    );

    this.soundFx = new SynthSound();
    this.input.keyboard?.addCapture("UP,DOWN,LEFT,RIGHT,SPACE,SHIFT");

    this.fightStarted = false;
    this.controlsEnabled = false;
    this.gameOver = false;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.comboExpires = 0;
    this.fightTimeMs = 0;
    this.hudAccumulator = 0;
    this.perfectDodgeReady = 0;
    this.powerDeniedCount = 0;

    this.touchInput = { left: false, right: false };
    this.touchPresses = {
      jump: false,
      slash: false,
      arcSlash: false,
      dash: false,
      power: false,
    };

    this.bridge.on("start", this.beginFight, this);
    this.bridge.on("retry", this.resetFight, this);
    this.bridge.on("reset", this.resetToIdle, this);
    this.bridge.on("pause", this.handlePause, this);
    this.bridge.on("toggle-sound", this.handleToggleSound, this);
    this.bridge.on("touch-move", this.handleTouchMove, this);
    this.bridge.on("touch-action", this.handleTouchAction, this);
    this.events.once("shutdown", this.onShutdown, this);

    this.physics.pause();
    this.emitHud();

    this.bridge.sceneReady = true;
    this.bridge.emit("ready");
  }

  createTextures(): void {
    const graphics = this.make.graphics({ x: 0, y: 0 }, false);

    graphics.fillStyle(0xffffff, 1);
    graphics.fillCircle(5, 5, 5);
    graphics.generateTexture("spark", 10, 10);
    graphics.clear();

    for (let i = 10; i >= 1; i -= 1) {
      graphics.fillStyle(0xffffff, 0.045);
      graphics.fillCircle(32, 32, i * 3);
    }
    graphics.generateTexture("glow", 64, 64);
    graphics.clear();

    graphics.fillStyle(0xffffff, 1);
    graphics.fillRect(0, 0, 4, 4);
    graphics.generateTexture("pixel", 4, 4);
    graphics.clear();


    graphics.lineStyle(12, 0xffbe0b, 0.22);
    graphics.beginPath();
    graphics.arc(28, 28, 19, Phaser.Math.DegToRad(-64), Phaser.Math.DegToRad(64));
    graphics.strokePath();
    graphics.lineStyle(7, 0xffbe0b, 1);
    graphics.beginPath();
    graphics.arc(28, 28, 19, Phaser.Math.DegToRad(-64), Phaser.Math.DegToRad(64));
    graphics.strokePath();
    graphics.lineStyle(2.5, 0xffffff, 0.95);
    graphics.beginPath();
    graphics.arc(28, 28, 14.5, Phaser.Math.DegToRad(-50), Phaser.Math.DegToRad(50));
    graphics.strokePath();
    graphics.generateTexture("arc-slash", 56, 56);
    graphics.clear();


    for (let i = 14; i >= 1; i -= 1) {
      graphics.fillStyle(0xb44dff, 0.028);
      graphics.fillCircle(36, 36, i * 2.5);
    }
    graphics.fillStyle(0xb44dff, 0.28);
    graphics.beginPath();
    graphics.moveTo(36, 8);
    graphics.lineTo(64, 36);
    graphics.lineTo(36, 64);
    graphics.lineTo(8, 36);
    graphics.closePath();
    graphics.fillPath();
    graphics.lineStyle(5, 0xff9df5, 0.95);
    graphics.beginPath();
    graphics.moveTo(36, 8);
    graphics.lineTo(64, 36);
    graphics.lineTo(36, 64);
    graphics.lineTo(8, 36);
    graphics.closePath();
    graphics.strokePath();
    graphics.lineStyle(2, 0xffffff, 0.9);
    graphics.beginPath();
    graphics.moveTo(36, 20);
    graphics.lineTo(52, 36);
    graphics.lineTo(36, 52);
    graphics.lineTo(20, 36);
    graphics.closePath();
    graphics.strokePath();
    graphics.generateTexture("shockwave", 72, 72);
    graphics.destroy();
  }

  buildArena(): void {
    const width = GAME_WIDTH;
    const height = GAME_HEIGHT;


    const bg = this.add
      .image(width / 2, height / 2, "arena-bg")
      .setDepth(DEPTH.background);
    const cover = Math.max(width / bg.width, height / bg.height);
    bg.setScale(cover);



    this.add
      .rectangle(width / 2, height / 2, width, height, 0x090318, 0.34)
      .setDepth(DEPTH.background + 0.2);
    this.add
      .rectangle(width / 2, height / 2, width, height, 0x2a0a44, 0.12)
      .setDepth(DEPTH.background + 0.3);


    const shade = this.add.graphics().setDepth(DEPTH.floor);
    shade.fillGradientStyle(
      0x05020a,
      0x05020a,
      0x05020a,
      0x05020a,
      0,
      0,
      0.55,
      0.55,
    );
    shade.fillRect(0, GROUND_Y - 86, width, height - GROUND_Y + 86);

    this.add
      .rectangle(width / 2, GROUND_Y, width, 18, 0xb44dff, 0.06)
      .setDepth(DEPTH.floor + 1)
      .setBlendMode(Phaser.BlendModes.ADD);

    const edge = this.add
      .rectangle(width / 2, GROUND_Y, width, 2, 0xd17bff, 0.62)
      .setDepth(DEPTH.floor + 1)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({
      targets: edge,
      alpha: 0.24,
      duration: 1400,
      yoyo: true,
      repeat: -1,
    });

    for (const x of [150, 480, 810]) {
      const fog = this.add
        .ellipse(
          x,
          GROUND_Y + 10,
          Phaser.Math.Between(260, 400),
          42,
          0x7b2cbf,
          0.07,
        )
        .setDepth(DEPTH.backProp)
        .setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({
        targets: fog,
        x: x + Phaser.Math.Between(-50, 50),
        alpha: 0.02,
        duration: Phaser.Math.Between(4200, 7000),
        yoyo: true,
        repeat: -1,
      });
    }


    this.add
      .particles(0, 0, "spark", {
        x: { min: 0, max: width },
        y: { min: GROUND_Y - 40, max: GROUND_Y + 8 },
        lifespan: { min: 1500, max: 3000 },
        speedY: { min: -48, max: -14 },
        speedX: { min: -14, max: 14 },
        scale: { start: 0.5, end: 0 },
        alpha: { start: 0.7, end: 0 },
        frequency: 190,
        quantity: 1,
        tint: [0xff2e88, 0xb44dff, 0x35e0ff],
        blendMode: Phaser.BlendModes.ADD,
      })
      .setDepth(DEPTH.torch);
  }

  beginFight(): void {
    if (this.fightStarted) return;

    this.fightStarted = true;
    this.gameOver = false;
    this.controlsEnabled = false;
    this.soundFx.unlock();
    this.soundFx.startMusic();
    this.physics.resume();
    this.emitHud();

    this.announce("ROUND 1", "#35e0ff", 190, 54);

    this.time.delayedCall(900, () => {
      if (this.gameOver) return;

      this.announce("FIGHT!", "#ff2e88", 198, 74);
      this.soundFx.fight();
      this.controlsEnabled = true;
      this.boss.startFight();
      this.fightTimeMs = 0;
    });
  }

  resetFight(): void {
    this.soundFx.stopMusic();
    this.clearProjectiles();
    this.clearTouchInput();

    this.player.reset(PLAYER_START.x, PLAYER_START.y);
    this.boss.reset(BOSS_START.x, BOSS_START.y);

    this.fightStarted = false;
    this.gameOver = false;
    this.controlsEnabled = false;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.comboExpires = 0;
    this.fightTimeMs = 0;
    this.hudAccumulator = 0;
    this.perfectDodgeReady = 0;
    this.powerDeniedCount = 0;

    this.emitHud();
    this.beginFight();
  }

  resetToIdle(): void {
    if (this.scene.isPaused()) this.scene.resume();

    this.soundFx.stopMusic();
    this.clearProjectiles();
    this.clearTouchInput();

    this.player.reset(PLAYER_START.x, PLAYER_START.y);
    this.boss.reset(BOSS_START.x, BOSS_START.y);

    this.fightStarted = false;
    this.gameOver = false;
    this.controlsEnabled = false;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.comboExpires = 0;
    this.fightTimeMs = 0;
    this.hudAccumulator = 0;
    this.perfectDodgeReady = 0;
    this.powerDeniedCount = 0;

    this.physics.pause();
    this.bridge.emit("paused", false);
    this.emitHud();
  }

  handlePause(): void {
    if (!this.fightStarted || this.gameOver) return;

    if (this.scene.isPaused()) {
      this.scene.resume();
      this.soundFx.startMusic();
      this.bridge.emit("paused", false);
    } else {
      this.scene.pause();
      this.soundFx.stopMusic();
      this.bridge.emit("paused", true);
    }
  }

  handleToggleSound(): void {
    const muted = this.soundFx.toggleMute();
    this.bridge.emit("muted", muted);
  }

  handleTouchMove({ dir, down }: TouchMovePayload = {}): void {
    if (dir === "left") this.touchInput.left = Boolean(down);
    if (dir === "right") this.touchInput.right = Boolean(down);
  }

  handleTouchAction(action: TouchActionId): void {
    if (!this.controlsEnabled || this.gameOver) return;
    if (action in this.touchPresses) this.touchPresses[action] = true;
  }

  consumeTouchPress(action: TouchActionId): boolean {
    if (!this.touchPresses[action]) return false;
    this.touchPresses[action] = false;
    return true;
  }

  clearTouchInput(): void {
    this.touchInput.left = false;
    this.touchInput.right = false;
    for (const action of Object.keys(this.touchPresses) as TouchActionId[]) {
      this.touchPresses[action] = false;
    }
  }

  update(time: number, delta: number): void {
    if (!this.fightStarted || this.gameOver) return;

    this.player.update(time);
    this.boss.update(time);

    if (this.controlsEnabled) {
      this.fightTimeMs += Math.min(delta, 100);
    }

    if (this.combo > 0 && time > this.comboExpires) {
      this.combo = 0;
    }

    this.hudAccumulator += delta;
    if (this.hudAccumulator >= 100) {
      this.hudAccumulator = 0;
      this.emitHud();
    }
  }

  emitHud(): void {
    const hud: HudState = {
      playerHp: Math.max(0, this.player.hp),
      playerMaxHp: this.player.maxHp,
      bossHp: Math.max(0, this.boss.hp),
      bossMaxHp: this.boss.maxHp,
      phase: this.boss.phase,
      score: this.score,
      combo: this.combo,
      maxCombo: this.maxCombo,
      timeMs: this.fightTimeMs,
      power: Math.round(this.player.power),
      maxPower: this.player.maxPower,
      powerReady: this.player.power >= this.player.maxPower,
      powerDenied: this.powerDeniedCount,
      muted: this.soundFx.muted,
    };

    this.bridge.emit("hud", hud);
  }

  addScore(amount: number): void {
    const now = this.time.now;
    if (now > this.comboExpires) this.combo = 0;

    this.combo += 1;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.comboExpires = now + 2500;
    this.score += amount * 10 * Math.min(this.combo, 6);
    this.emitHud();
  }

  showDamage(x: number, y: number, amount: number, color: string): void {
    const text = this.add
      .text(x, y, `${Math.round(amount)}`, {
        fontFamily: "'Press Start 2P', monospace",
        fontSize: "14px",
        color,
        stroke: "#05020a",
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.text);

    this.tweens.add({
      targets: text,
      y: y - 48,
      alpha: 0,
      duration: 650,
      ease: "Cubic.Out",
      onComplete: () => text.destroy(),
    });
  }

  announce(text: string, color: string, y = 196, size = 56): void {
    const label = this.add
      .text(GAME_WIDTH / 2, y, text, {
        fontFamily: "'Press Start 2P', monospace",
        fontSize: `${size}px`,
        color,
        stroke: "#05020a",
        strokeThickness: 8,
        shadow: {
          offsetX: 4,
          offsetY: 4,
          color: "#000000",
          blur: 0,
          fill: true,
        },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.announcement)
      .setScale(0.5)
      .setAlpha(0);

    this.tweens.add({
      targets: label,
      alpha: 1,
      scale: 1,
      duration: 180,
      ease: "Back.Out",
    });
    this.tweens.add({
      targets: label,
      alpha: 0,
      delay: 820,
      duration: 260,
      onComplete: () => label.destroy(),
    });
  }

  spawnTelegraph(x: number, color: number, duration: number): void {
    const ring = this.add
      .ellipse(x, GROUND_Y - 4, 44, 14, color, 0.08)
      .setStrokeStyle(2, color, 0.95)
      .setDepth(DEPTH.effects - 1);

    this.tweens.add({
      targets: ring,
      scaleX: 3.2,
      scaleY: 2.2,
      alpha: 0,
      duration,
      ease: "Sine.Out",
      onComplete: () => ring.destroy(),
    });
  }

  spawnArcSlash(x: number, y: number, direction: number): void {
    const wave = this.add
      .image(x, y, "arc-slash")
      .setFlipX(direction < 0)
      .setScale(1.05)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.projectiles);

    this.physics.add.existing(wave);


    this.playerProjectiles.add(wave);
    const body = wave.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setSize(34, 34, true);
    body.setVelocityX(direction * 660);
    wave.setData("damage", PLAYER_CONFIG.arcSlashDamage);

    this.tweens.add({
      targets: wave,
      scaleX: { from: 1.05, to: 1.18 },
      scaleY: { from: 0.88, to: 1.08 },
      duration: 150,
      yoyo: true,
      repeat: -1,
    });

    this.soundFx.arcSlash();
    this.time.delayedCall(1600, () => {
      if (wave.active) wave.destroy();
    });
  }

  spawnShockwave(x: number, direction: number, damage: number): void {
    const wave = this.add
      .image(x, GROUND_Y - 24, "shockwave")
      .setScale(0.86)
      .setAngle(45)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.projectiles);

    this.physics.add.existing(wave);

    this.bossProjectiles.add(wave);
    const body = wave.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setSize(40, 40, true);
    body.setVelocityX(direction * 390);
    wave.setData("damage", damage);

    this.tweens.add({
      targets: wave,
      angle: 405,
      scaleX: { from: 0.8, to: 0.96 },
      scaleY: { from: 0.8, to: 0.96 },
      alpha: { from: 1, to: 0.72 },
      duration: 170,
      yoyo: true,
      repeat: -1,
    });

    this.time.delayedCall(2400, () => {
      if (wave.active) wave.destroy();
    });
  }

  spawnOrbs(x: number, y: number): void {
    const target = this.player.body.center;
    const baseAngle = Phaser.Math.Angle.Between(x, y, target.x, target.y);

    for (let i = -1; i <= 1; i += 1) {
      const orb = this.add
        .image(x, y, "glow")
        .setTint(0xb44dff)
        .setScale(0.5)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(DEPTH.projectiles);

      this.physics.add.existing(orb);

      this.bossProjectiles.add(orb);
      const body = orb.body as Phaser.Physics.Arcade.Body;
      body.setAllowGravity(false);
      body.setSize(26, 26, true);

      const angle = baseAngle + i * 0.18;
      body.setVelocity(Math.cos(angle) * 300, Math.sin(angle) * 300);
      orb.setData("damage", BOSS_CONFIG.orbDamage);

      this.tweens.add({
        targets: orb,
        scale: { from: 0.5, to: 0.72 },
        duration: 220,
        yoyo: true,
        repeat: -1,
      });

      this.time.delayedCall(2600, () => {
        if (orb.active) orb.destroy();
      });
    }
  }

  spawnDashTrail(boss: Boss): void {
    for (let i = 0; i < 5; i += 1) {
      this.time.delayedCall(i * 55, () => {
        if (!boss.active || boss.dead) return;

        const ghost = this.add
          .image(boss.x, boss.y, "boss", boss.frame.name)
          .setScale(4)
          .setFlipX(boss.flipX)
          .setTint(0x35e0ff)
          .setAlpha(0.35)
          .setDepth(DEPTH.effects - 1);

        this.tweens.add({
          targets: ghost,
          alpha: 0,
          duration: 220,
          onComplete: () => ghost.destroy(),
        });
      });
    }
  }

  spawnGroundBurst(x: number, y: number): void {
    const emitter = this.add
      .particles(x, y, "spark", {
        speed: { min: 110, max: 310 },
        angle: { min: 200, max: 340 },
        gravityY: 650,
        lifespan: { min: 300, max: 700 },
        scale: { start: 1, end: 0 },
        quantity: 20,
        tint: [0xb44dff, 0xff2e88],
        blendMode: Phaser.BlendModes.ADD,
        emitting: false,
      })
      .setDepth(DEPTH.effects);
    emitter.explode(20);
    this.time.delayedCall(900, () => emitter.destroy());

    const ring = this.add
      .ellipse(x, GROUND_Y - 4, 60, 16)
      .setStrokeStyle(4, 0xd17bff, 1)
      .setDepth(DEPTH.effects);
    this.tweens.add({
      targets: ring,
      scaleX: 5,
      scaleY: 3,
      alpha: 0,
      duration: 380,
      ease: "Cubic.Out",
      onComplete: () => ring.destroy(),
    });
  }

  hitSpark(x: number, y: number, color: number): void {
    const emitter = this.add
      .particles(x, y, "spark", {
        speed: { min: 80, max: 280 },
        angle: { min: 0, max: 360 },
        lifespan: { min: 220, max: 500 },
        scale: { start: 1, end: 0 },
        quantity: 12,
        tint: color,
        blendMode: Phaser.BlendModes.ADD,
        emitting: false,
      })
      .setDepth(DEPTH.effects);
    emitter.explode(12);
    this.time.delayedCall(700, () => emitter.destroy());
  }

  spawnExplosion(x: number, y: number): void {
    for (const tint of [0xffd447, 0xff2e88, 0xb44dff]) {
      const emitter = this.add
        .particles(x, y, "spark", {
          speed: { min: 60, max: 360 },
          angle: { min: 0, max: 360 },
          gravityY: 250,
          lifespan: { min: 350, max: 900 },
          scale: { start: 1.4, end: 0 },
          quantity: 24,
          tint,
          blendMode: Phaser.BlendModes.ADD,
          emitting: false,
        })
        .setDepth(DEPTH.effects);
      emitter.explode(24);
      this.time.delayedCall(1100, () => emitter.destroy());
    }

    const ring = this.add
      .circle(x, y, 12)
      .setStrokeStyle(6, 0xffd447, 1)
      .setDepth(DEPTH.effects);
    this.tweens.add({
      targets: ring,
      scale: 9,
      alpha: 0,
      duration: 650,
      ease: "Cubic.Out",
      onComplete: () => ring.destroy(),
    });
  }

  spawnPlayerSlashEffect(x: number, y: number, direction: number): void {
    const slash = this.add.graphics().setDepth(DEPTH.effects);
    slash.setBlendMode(Phaser.BlendModes.ADD);

    slash.lineStyle(6, 0xff2e88, 1);
    slash.beginPath();
    slash.arc(
      0,
      0,
      56,
      Phaser.Math.DegToRad(-70),
      Phaser.Math.DegToRad(70),
      false,
    );
    slash.strokePath();

    slash.lineStyle(2, 0xffffff, 0.9);
    slash.beginPath();
    slash.arc(
      0,
      0,
      45,
      Phaser.Math.DegToRad(-55),
      Phaser.Math.DegToRad(55),
      false,
    );
    slash.strokePath();

    slash.setPosition(x, y);
    slash.setScale(direction, 1);

    this.tweens.add({
      targets: slash,
      alpha: 0,
      scaleX: direction * 1.35,
      scaleY: 1.35,
      duration: 190,
      onComplete: () => slash.destroy(),
    });
  }

  spawnPowerArc(
    x: number,
    y: number,
    direction: number,
    finalHit = false,
  ): void {
    const slash = this.add.graphics().setDepth(DEPTH.effects);
    slash.setBlendMode(Phaser.BlendModes.ADD);

    const radius = finalHit ? 104 : 78;
    const color = finalHit ? 0xffd447 : 0xff8c1a;

    slash.lineStyle(finalHit ? 12 : 8, color, 1);
    slash.beginPath();
    slash.arc(
      0,
      0,
      radius,
      Phaser.Math.DegToRad(-80),
      Phaser.Math.DegToRad(80),
      false,
    );
    slash.strokePath();

    slash.lineStyle(finalHit ? 4 : 3, 0xffffff, 0.9);
    slash.beginPath();
    slash.arc(
      0,
      0,
      radius * 0.74,
      Phaser.Math.DegToRad(-65),
      Phaser.Math.DegToRad(65),
      false,
    );
    slash.strokePath();

    slash.setPosition(x, y);
    slash.setScale(direction, 1);

    this.tweens.add({
      targets: slash,
      alpha: 0,
      scaleX: direction * (finalHit ? 1.5 : 1.35),
      scaleY: finalHit ? 1.5 : 1.3,
      duration: finalHit ? 260 : 180,
      onComplete: () => slash.destroy(),
    });
  }

  onPowerStart(player: Player): void {
    const center = player.body.center;

    const glow = this.add
      .image(center.x, center.y - 10, "glow")
      .setTint(0xffd447)
      .setScale(1.6)
      .setAlpha(0.7)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.effects);
    this.tweens.add({
      targets: glow,
      scale: 2.8,
      alpha: 0,
      duration: 420,
      onComplete: () => glow.destroy(),
    });

    const ring = this.add
      .ellipse(center.x, GROUND_Y - 4, 60, 18)
      .setStrokeStyle(3, 0xffd447, 0.9)
      .setDepth(DEPTH.effects);
    this.tweens.add({
      targets: ring,
      scaleX: 3.4,
      scaleY: 2.4,
      alpha: 0,
      duration: 360,
      ease: "Cubic.Out",
      onComplete: () => ring.destroy(),
    });

    this.cameras.main.shake(120, 0.004);
  }

  resolvePowerHit(index: number): void {
    if (this.gameOver || this.boss.dead || this.player.dead) return;
    if (!this.player.isPowerAttacking) return;

    const playerCenter = this.player.body.center;
    const bossCenter = this.boss.body.center;
    const dx = bossCenter.x - playerCenter.x;
    const dy = bossCenter.y - playerCenter.y;
    const inFront = dx * this.player.facing > 0;
    const finalHit = index === 2;
    const damage = PLAYER_CONFIG.powerDamage[index] ?? 12;

    this.spawnPowerArc(
      playerCenter.x + this.player.facing * (finalHit ? 56 : 44),
      playerCenter.y - 8,
      this.player.facing,
      finalHit,
    );

    if (!inFront) return;
    if (Math.abs(dx) >= PLAYER_CONFIG.powerRange) return;
    if (Math.abs(dy) >= PLAYER_CONFIG.powerVerticalTolerance) return;

    this.boss.takeDamage(damage);

    if (finalHit) {
      this.hitSpark(bossCenter.x, bossCenter.y - 10, 0xffd447);
      this.boss.applyKnockback(this.player.facing * 340, 240);
      this.cameras.main.shake(240, 0.012);
      this.cameras.main.flash(110, 255, 214, 100);
    } else {
      this.cameras.main.shake(90, 0.004);
    }
  }

  onPerfectDodge(): void {
    const now = this.time.now;
    if (now < this.perfectDodgeReady) return;
    this.perfectDodgeReady = now + 450;

    this.player.addPower(PLAYER_CONFIG.powerGain.perfectDodge);
    this.announce("PERFECT DODGE", "#35e0ff", 150, 32);
    this.cameras.main.flash(120, 60, 220, 255);
    this.soundFx.perfectDodge();

    const center = this.player.body.center;
    const ring = this.add
      .circle(center.x, center.y, 18)
      .setStrokeStyle(4, 0x35e0ff, 1)
      .setDepth(DEPTH.effects);
    this.tweens.add({
      targets: ring,
      scale: 3.4,
      alpha: 0,
      duration: 300,
      ease: "Cubic.Out",
      onComplete: () => ring.destroy(),
    });
  }

  powerDenied(): void {
    this.soundFx.powerDenied();
    this.powerDeniedCount += 1;
    this.emitHud();
  }

  spawnBossSlashEffect(x: number, y: number, direction: number): void {
    const slash = this.add.graphics().setDepth(DEPTH.effects);
    slash.setBlendMode(Phaser.BlendModes.ADD);

    slash.lineStyle(10, 0xff3355, 0.9);
    slash.beginPath();
    slash.arc(
      0,
      0,
      78,
      Phaser.Math.DegToRad(-75),
      Phaser.Math.DegToRad(75),
      false,
    );
    slash.strokePath();

    slash.lineStyle(4, 0xffd447, 0.9);
    slash.beginPath();
    slash.arc(
      0,
      0,
      62,
      Phaser.Math.DegToRad(-60),
      Phaser.Math.DegToRad(60),
      false,
    );
    slash.strokePath();

    slash.setPosition(x, y);
    slash.setScale(direction, 1);

    this.tweens.add({
      targets: slash,
      alpha: 0,
      scaleX: direction * 1.3,
      scaleY: 1.3,
      duration: 230,
      onComplete: () => slash.destroy(),
    });
  }

  resolvePlayerSlash(): void {
    if (this.gameOver || this.boss.dead || this.player.dead) return;

    const playerCenter = this.player.body.center;
    const bossCenter = this.boss.body.center;
    const dx = bossCenter.x - playerCenter.x;
    const dy = bossCenter.y - playerCenter.y;
    const inFront = dx * this.player.facing > 0;

    this.spawnPlayerSlashEffect(
      playerCenter.x + this.player.facing * 38,
      playerCenter.y - 8,
      this.player.facing,
    );

    if (inFront && Math.abs(dx) < 142 && Math.abs(dy) < 82) {
      this.boss.takeDamage(PLAYER_CONFIG.slashDamage);
      this.player.addPower(PLAYER_CONFIG.powerGain.slash);
    }
  }

  resolveBossSlash(boss: Boss): void {
    if (this.gameOver || this.player.dead || boss.dead) return;

    const bossCenter = boss.body.center;
    const playerCenter = this.player.body.center;
    const dx = playerCenter.x - bossCenter.x;
    const dy = playerCenter.y - bossCenter.y;
    const inFront = dx * boss.facing > 0;

    if (inFront && Math.abs(dx) < 138 && Math.abs(dy) < 84) {
      this.player.takeDamage(BOSS_CONFIG.slashDamage, bossCenter.x);
      this.hitSpark(playerCenter.x, playerCenter.y - 10, 0xff3355);
    }
  }

  onBossTouch(
    playerObj: ArcadeCallbackParam,
    bossObj: ArcadeCallbackParam,
  ): void {
    if (!(playerObj instanceof Player) || !(bossObj instanceof Boss)) return;

    const player = playerObj;
    const boss = bossObj;

    if (!this.fightStarted || this.gameOver || boss.dead || player.dead) {
      return;
    }

    const damage =
      boss.state === "STRIKE" && boss.attackType === "dash"
        ? BOSS_CONFIG.dashDamage
        : BOSS_CONFIG.contactDamage;

    player.takeDamage(damage, boss.x);
  }

  onPlayerProjectileHit(
    first: ArcadeCallbackParam,
    second: ArcadeCallbackParam,
  ): void {
    const boss =
      first instanceof Boss ? first : second instanceof Boss ? second : null;
    const wave = boss === first ? second : first;

    if (
      !boss ||
      !isGameObjectWithBody(wave) ||
      !wave.active ||
      boss.dead ||
      this.gameOver
    ) {
      return;
    }

    const damage =
      (wave.getData("damage") as number | undefined) ??
      PLAYER_CONFIG.arcSlashDamage;
    boss.takeDamage(damage);
    this.player.addPower(PLAYER_CONFIG.powerGain.arcSlash);
    const waveCenter = wave.body.center;
    this.hitSpark(waveCenter.x, waveCenter.y, 0xffbe0b);
    wave.destroy();
  }

  onBossProjectileHit(
    first: ArcadeCallbackParam,
    second: ArcadeCallbackParam,
  ): void {
    if (this.gameOver) return;

    const player =
      first instanceof Player
        ? first
        : second instanceof Player
          ? second
          : null;
    const wave = player === first ? second : first;

    if (
      !player ||
      !isGameObjectWithBody(wave) ||
      !wave.active ||
      player.dead ||
      this.gameOver
    ) {
      return;
    }

    const damage =
      (wave.getData("damage") as number | undefined) ?? BOSS_CONFIG.waveDamage;
    const waveCenter = wave.body.center;
    player.takeDamage(damage, waveCenter.x);
    this.hitSpark(waveCenter.x, waveCenter.y, 0xb44dff);
    wave.destroy();
  }

  onPlayerDeath(): void {
    if (this.gameOver) return;

    this.gameOver = true;
    this.controlsEnabled = false;
    this.clearTouchInput();
    this.boss.stopAI();
    this.soundFx.stopMusic();
    this.soundFx.defeat();
    this.cameras.main.flash(260, 140, 0, 24);
    this.cameras.main.shake(420, 0.01);

    this.time.delayedCall(1500, () => {
      this.bridge.emit("gameover", {
        result: "defeat",
        score: this.score,
        maxCombo: this.maxCombo,
        timeMs: this.fightTimeMs,
      });
    });
  }

  onBossDefeated(): void {
    if (this.gameOver) return;

    this.gameOver = true;
    this.controlsEnabled = false;
    this.clearTouchInput();
    this.player.setVelocity(0, 0);
    this.soundFx.stopMusic();
    this.soundFx.victory();

    this.announce("K.O.", "#ffd447", 198, 84);
    this.cameras.main.shake(600, 0.014);
    this.cameras.main.flash(220, 255, 220, 80);
    this.spawnExplosion(this.boss.x, this.boss.y - 18);

    this.time.delayedCall(1900, () => {
      this.bridge.emit("gameover", {
        result: "victory",
        score: this.score,
        maxCombo: this.maxCombo,
        timeMs: this.fightTimeMs,
      });
    });
  }

  onBossPhase(phase: number): void {
    this.soundFx.roar();
    this.cameras.main.flash(180, 90, 0, 160);
    this.cameras.main.shake(280, 0.008);
    this.announce(
      phase === 3 ? "BERSERK!" : "ENRAGED!",
      phase === 3 ? "#ff2e88" : "#b44dff",
      190,
      50,
    );
    this.spawnExplosion(this.boss.body.center.x, this.boss.body.center.y - 10);

    this.time.delayedCall(90, () => {
      if (!this.boss.dead) {
        this.boss.setTint(0xb44dff);
        this.time.delayedCall(420, () => {
          if (!this.boss.dead) this.boss.clearTint();
        });
      }
    });
  }

  clearProjectiles(): void {
    this.playerProjectiles.clear(true, true);
    this.bossProjectiles.clear(true, true);
  }

  onShutdown(): void {
    this.bridge.sceneReady = false;
    this.bridge.off("start", this.beginFight, this);
    this.bridge.off("retry", this.resetFight, this);
    this.bridge.off("reset", this.resetToIdle, this);
    this.bridge.off("pause", this.handlePause, this);
    this.bridge.off("toggle-sound", this.handleToggleSound, this);
    this.bridge.off("touch-move", this.handleTouchMove, this);
    this.bridge.off("touch-action", this.handleTouchAction, this);
    this.soundFx.stopMusic();
    this.soundFx.close();
  }
}
