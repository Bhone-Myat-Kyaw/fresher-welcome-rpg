import Phaser from "phaser";
import type { BossRoomScene } from "../scenes/BossRoomScene";
import type { Player } from "./Player";
import type { BossAttackType, BossState } from "../types";
import { BOSS_CONFIG, DEPTH, GROUND_Y } from "../constants";

interface AttackData {
  windup: number;
  recover: number;
  color: number;
}

const ATTACK_DATA: Record<BossAttackType, AttackData> = {
  slash: { windup: 470, recover: 780, color: 0xff3355 },
  shockwave: { windup: 650, recover: 880, color: 0xb44dff },
  dash: { windup: 420, recover: 720, color: 0x35e0ff },
  orbs: { windup: 520, recover: 760, color: 0xb44dff },
};

export class Boss extends Phaser.Physics.Arcade.Sprite {
  declare scene: BossRoomScene;
  declare body: Phaser.Physics.Arcade.Body;

  shadow: Phaser.GameObjects.Ellipse;
  aura: Phaser.GameObjects.Image;

  maxHp: number;
  hp: number;
  phase: number;
  player: Player;
  facing: number;
  dead = false;
  aiActive = false;
  state: BossState = "IDLE";
  stateUntil = 0;
  attackType: BossAttackType | null = null;
  strikeQueued = false;
  knockbackUntil = 0;

  constructor(scene: BossRoomScene, x: number, y: number, player: Player) {
    super(scene, x, y, "boss");

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setScale(4);
    this.setDepth(DEPTH.entities);
    this.setCollideWorldBounds(true);
    this.body.setSize(35, 30, false);

    this.shadow = scene.add
      .ellipse(x - 10, GROUND_Y - 2, 150, 22, 0x000000, 0.5)
      .setDepth(DEPTH.entities - 1);
    this.aura = scene.add
      .image(x - 10, y + 4, "glow")
      .setTint(0x8a2be2)
      .setScale(3.4)
      .setAlpha(0.24)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.entities - 1);

    this.maxHp = BOSS_CONFIG.maxHp;
    this.hp = this.maxHp;
    this.phase = 1;
    this.player = player;
    this.facing = -1;
    this.dead = false;
    this.aiActive = false;
    this.state = "IDLE";
    this.stateUntil = 0;
    this.attackType = null;
    this.strikeQueued = false;
    this.knockbackUntil = 0;

    this.setFacing(-1);
    this.play("boss-idle");
  }

  setFacing(direction: number): void {
    this.facing = direction < 0 ? -1 : 1;
    this.setFlipX(this.facing < 0);
    this.body.setOffset(this.facing < 0 ? 26 : 19, 34);
  }

  preUpdate(time: number, delta: number): void {
    super.preUpdate(time, delta);

    if (this.aura) this.aura.setPosition(this.x - 10, this.y + 4);
    if (this.shadow) this.shadow.setPosition(this.x - 10, GROUND_Y - 2);
  }

  facePlayer(): void {
    const dx = this.player.body.center.x - this.body.center.x;
    if (Math.abs(dx) > 4) this.setFacing(dx < 0 ? -1 : 1);
  }

  startFight(): void {
    this.aiActive = true;
    this.state = "IDLE";
    this.stateUntil = this.scene.time.now + 700;
    this.setVelocityX(0);
    this.play("boss-idle", true);
  }

  stopAI(): void {
    this.aiActive = false;
    this.setVelocityX(0);
    this.clearTint();
    if (!this.dead) this.play("boss-idle", true);
  }

  update(time: number): void {
    if (!this.aiActive || this.dead || this.scene.gameOver) return;



    if (time < this.knockbackUntil) return;

    if (this.state === "CHASE") {
      const dx = this.player.body.center.x - this.body.center.x;
      const direction = dx < 0 ? -1 : 1;
      this.setFacing(direction);
      this.setVelocityX(direction * this.getSpeed());

      if (Math.abs(dx) < 155 || time >= this.stateUntil) {
        this.beginAttack(time, this.chooseCloseAttack());
        return;
      }
    }

    if (time < this.stateUntil) return;

    switch (this.state) {
      case "IDLE":
        this.think(time);
        break;
      case "WINDUP":
        this.strike(time);
        break;
      case "STRIKE":
        this.recover(time);
        break;
      case "RECOVER":
        this.idle(time, 220);
        break;
      default:
        break;
    }
  }

  getSpeed(): number {
    return [0, 125, 165, 205][this.phase] ?? 0;
  }

  getPhaseFactor(): number {
    return [1, 0.85, 0.7][this.phase - 1] ?? 1;
  }

  getDistance(): number {
    return Math.abs(this.player.body.center.x - this.body.center.x);
  }

  think(time: number): void {
    this.facePlayer();
    const distance = this.getDistance();

    if (distance > 235 && Math.random() < 0.6) {
      this.state = "CHASE";
      this.stateUntil = time + 1000;
      this.play("boss-run", true);
      return;
    }

    this.beginAttack(time, this.chooseAttack(distance));
  }

  chooseAttack(distance: number): BossAttackType {
    if (distance < 165) {
      return Math.random() < 0.22 && this.phase >= 2 ? "dash" : "slash";
    }

    if (distance < 340) {
      if (this.phase >= 2 && Math.random() < 0.4) return "dash";
      if (this.phase >= 2 && Math.random() < 0.3) return "orbs";
      return "shockwave";
    }

    if (this.phase >= 2 && Math.random() < 0.5) return "orbs";
    return "shockwave";
  }

  chooseCloseAttack(): BossAttackType {
    if (this.phase >= 2 && Math.random() < 0.25) return "dash";
    return "slash";
  }

  beginAttack(time: number, type: BossAttackType): void {
    const data = ATTACK_DATA[type];

    this.state = "WINDUP";
    this.attackType = type;
    this.strikeQueued = false;
    this.stateUntil = time + data.windup * this.getPhaseFactor();
    this.setVelocityX(0);
    this.facePlayer();
    this.play("boss-idle", true);
    this.setTint(data.color);

    this.scene.spawnTelegraph(
      this.body.center.x,
      data.color,
      data.windup * this.getPhaseFactor(),
    );
  }

  strike(time: number): void {
    const type = this.attackType;
    this.state = "STRIKE";
    this.strikeQueued = true;
    this.clearTint();

    switch (type) {
      case "slash": {
        this.play("boss-attack");
        this.setVelocityX(this.facing * 250);
        this.stateUntil = time + 430;
        this.scene.cameras.main.shake(80, 0.0035);

        this.scene.time.delayedCall(105, () => {
          if (this.dead || this.state !== "STRIKE") return;
          this.scene.resolveBossSlash(this);
          this.scene.spawnBossSlashEffect(
            this.body.center.x + this.facing * 55,
            this.body.center.y - 10,
            this.facing,
          );
        });
        break;
      }

      case "shockwave": {
        this.play("boss-attack");
        this.setVelocityX(0);
        this.stateUntil = time + 520;
        this.scene.soundFx.slam();
        this.scene.cameras.main.shake(190, 0.009);
        this.scene.spawnGroundBurst(this.body.center.x, this.body.center.y + 30);

        this.scene.spawnShockwave(
          this.body.center.x + this.facing * 60,
          this.facing,
          BOSS_CONFIG.waveDamage,
        );

        if (this.phase >= 3) {
          this.scene.spawnShockwave(
            this.body.center.x - this.facing * 60,
            -this.facing,
            BOSS_CONFIG.waveDamage,
          );
        }
        break;
      }

      case "dash": {
        this.play("boss-run");
        this.setVelocityX(this.facing * 820);
        this.stateUntil = time + 340;
        this.scene.soundFx.dash();
        this.scene.cameras.main.shake(120, 0.004);
        this.scene.spawnDashTrail(this);
        break;
      }

      case "orbs": {
        this.play("boss-attack");
        this.setVelocityX(0);
        this.stateUntil = time + 540;
        this.scene.soundFx.orb();
        this.scene.spawnOrbs(
          this.body.center.x + this.facing * 45,
          this.body.center.y - 18,
        );
        break;
      }

      default:
        this.stateUntil = time + 300;
        break;
    }
  }

  recover(time: number): void {
    this.state = "RECOVER";
    this.setVelocityX(0);
    this.clearTint();
    this.play("boss-idle", true);

    const base = this.attackType ? ATTACK_DATA[this.attackType].recover : 700;
    this.stateUntil = time + base * this.getPhaseFactor();
  }

  idle(time: number, delay: number): void {
    this.state = "IDLE";
    this.setVelocityX(0);
    this.stateUntil = time + delay;
  }

  applyKnockback(vx: number, duration = 220): void {
    if (this.dead) return;

    const until = this.scene.time.now + duration;
    this.knockbackUntil = until;
    this.state = "IDLE";
    this.stateUntil = Math.max(this.stateUntil, until);
    this.strikeQueued = false;
    this.clearTint();
    this.setVelocityX(vx);
    this.play("boss-hurt", true);
  }

  takeDamage(amount: number): void {
    if (this.dead) return;

    this.hp = Math.max(0, this.hp - amount);
    this.scene.soundFx.hit();
    this.scene.cameras.main.shake(75, 0.004);
    this.scene.showDamage(this.x, this.y - 58, amount, "#ffd447");
    this.scene.hitSpark(this.body.center.x, this.body.center.y - 10, 0xff2e88);
    this.scene.addScore(amount);

    this.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    this.scene.time.delayedCall(70, () => {
      if (this.active && !this.dead) this.clearTint();
    });

    const nextPhase =
      this.hp <= BOSS_CONFIG.phaseThreeHp
        ? 3
        : this.hp <= BOSS_CONFIG.phaseTwoHp
          ? 2
          : 1;

    if (nextPhase > this.phase) {
      this.phase = nextPhase;
      this.scene.onBossPhase(this.phase);
    }

    this.scene.emitHud();

    if (this.hp <= 0) this.die();
  }

  die(): void {
    if (this.dead) return;

    this.dead = true;
    this.aiActive = false;
    this.state = "DEAD";
    this.setVelocity(0, 0);
    this.body.enable = false;
    this.clearTint();
    this.play("boss-death");
    this.scene.tweens.add({
      targets: [this.aura, this.shadow],
      alpha: 0,
      duration: 700,
    });
    this.scene.onBossDefeated();
  }

  reset(x: number, y: number): void {
    this.dead = false;
    this.hp = this.maxHp;
    this.phase = 1;
    this.aiActive = false;
    this.state = "IDLE";
    this.stateUntil = 0;
    this.attackType = null;
    this.strikeQueued = false;
    this.knockbackUntil = 0;

    this.body.enable = true;
    this.setAlpha(1);
    this.clearTint();
    this.setPosition(x, y);
    this.body.reset(x, y);
    this.setVelocity(0, 0);
    this.setFacing(-1);
    this.play("boss-idle", true);
    this.aura.setAlpha(0.24);
    this.shadow.setAlpha(0.5);
  }
}
