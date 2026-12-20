import Phaser from "phaser";
import type { BossRoomScene } from "../scenes/BossRoomScene";
import { DEPTH, GROUND_Y, PLAYER_CONFIG } from "../constants";

interface PlayerKeys {
  left: Phaser.Input.Keyboard.Key;
  right: Phaser.Input.Keyboard.Key;
  up: Phaser.Input.Keyboard.Key;
  attack: Phaser.Input.Keyboard.Key;
  altAttack: Phaser.Input.Keyboard.Key;
  arcSlash: Phaser.Input.Keyboard.Key;
  altArcSlash: Phaser.Input.Keyboard.Key;
  dash: Phaser.Input.Keyboard.Key;
  power: Phaser.Input.Keyboard.Key;
}

export class Player extends Phaser.Physics.Arcade.Sprite {
  declare scene: BossRoomScene;
  declare body: Phaser.Physics.Arcade.Body;

  shadow: Phaser.GameObjects.Ellipse;
  cursors: Phaser.Types.Input.Keyboard.CursorKeys;
  keys: PlayerKeys;

  maxHp: number;
  hp: number;
  facing: number;
  dead = false;
  isAttacking = false;
  attackEnd = 0;
  attackReady = 0;
  arcSlashReady = 0;
  dashUntil = 0;
  dashReady = 0;
  dashStartedAt = 0;
  invulnerableUntil = 0;

  power = 0;
  maxPower: number;
  isPowerAttacking = false;
  powerEnd = 0;
  powerInvulnUntil = 0;
  powerTimers: Phaser.Time.TimerEvent[] = [];

  constructor(scene: BossRoomScene, x: number, y: number) {
    super(scene, x, y, "player-idle");

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setScale(2);
    this.setDepth(DEPTH.entities);
    this.setCollideWorldBounds(true);
    this.body.setSize(21, 38, false);
    this.body.setMaxVelocity(900, 1000);

    this.shadow = scene.add
      .ellipse(x - 10, GROUND_Y - 2, 48, 12, 0x000000, 0.45)
      .setDepth(DEPTH.entities - 1);

    this.maxHp = PLAYER_CONFIG.maxHp;
    this.hp = this.maxHp;
    this.facing = 1;
    this.dead = false;
    this.isAttacking = false;
    this.attackEnd = 0;
    this.attackReady = 0;
    this.arcSlashReady = 0;
    this.dashUntil = 0;
    this.dashReady = 0;
    this.dashStartedAt = 0;
    this.invulnerableUntil = 0;

    this.power = 0;
    this.maxPower = PLAYER_CONFIG.powerMax;
    this.isPowerAttacking = false;
    this.powerEnd = 0;
    this.powerInvulnUntil = 0;
    this.powerTimers = [];

    const keyboard = scene.input.keyboard;
    if (!keyboard) throw new Error("Keyboard input is not available");

    this.cursors = keyboard.createCursorKeys();
    this.keys = keyboard.addKeys({
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
      up: Phaser.Input.Keyboard.KeyCodes.W,
      attack: Phaser.Input.Keyboard.KeyCodes.Z,
      altAttack: Phaser.Input.Keyboard.KeyCodes.J,
      arcSlash: Phaser.Input.Keyboard.KeyCodes.X,
      altArcSlash: Phaser.Input.Keyboard.KeyCodes.K,
      dash: Phaser.Input.Keyboard.KeyCodes.SHIFT,
      power: Phaser.Input.Keyboard.KeyCodes.C,
    }) as PlayerKeys;

    this.setFacing(1);
    this.play("player-idle");
  }

  setFacing(direction: number): void {
    this.facing = direction < 0 ? -1 : 1;
    this.setFlipX(this.facing < 0);



    this.body.setOffset(this.facing < 0 ? 55 : 44, 42);
  }

  preUpdate(time: number, delta: number): void {
    super.preUpdate(time, delta);
    if (this.shadow) this.shadow.setPosition(this.x - 10, GROUND_Y - 2);
  }

  update(time: number): void {
    if (this.dead) return;

    const scene = this.scene;

    if (!scene.controlsEnabled) {
      this.setVelocityX(0);
      this.updateAnimation(time);
      return;
    }

    const body = this.body;
    const onGround = body.blocked.down || body.touching.down;

    if (this.isPowerAttacking) {
      if (time < this.powerEnd) {
        this.play("player-power", true);
        return;
      }

      this.isPowerAttacking = false;
      this.powerEnd = 0;
      this.setVelocityX(0);
    }

    if (this.dashUntil > time) {
      this.setVelocityX(this.facing * PLAYER_CONFIG.dashSpeed);
      this.setVelocityY(0);
      this.play("player-roll", true);
      return;
    }

    if (this.dashUntil !== 0) {
      this.dashUntil = 0;
      this.dashStartedAt = 0;
      body.setAllowGravity(true);
    }

    const touch = scene.touchInput;
    const left =
      this.cursors.left.isDown || this.keys.left.isDown || touch.left;
    const right =
      this.cursors.right.isDown || this.keys.right.isDown || touch.right;
    const attackZ = Phaser.Input.Keyboard.JustDown(this.keys.attack);
    const attackJ = Phaser.Input.Keyboard.JustDown(this.keys.altAttack);
    const arcSlashX = Phaser.Input.Keyboard.JustDown(this.keys.arcSlash);
    const arcSlashK = Phaser.Input.Keyboard.JustDown(this.keys.altArcSlash);
    const powerC = Phaser.Input.Keyboard.JustDown(this.keys.power);
    const dashShift = Phaser.Input.Keyboard.JustDown(this.keys.dash);
    const dashCursor = Phaser.Input.Keyboard.JustDown(this.cursors.shift);
    const jumpUp = Phaser.Input.Keyboard.JustDown(this.cursors.up);
    const jumpSpace = Phaser.Input.Keyboard.JustDown(this.cursors.space);
    const jumpW = Phaser.Input.Keyboard.JustDown(this.keys.up);
    const attackPressed =
      attackZ || attackJ || scene.consumeTouchPress("slash");
    const arcSlashPressed =
      arcSlashX || arcSlashK || scene.consumeTouchPress("arcSlash");
    const powerPressed = powerC || scene.consumeTouchPress("power");
    const dashPressed =
      dashShift || dashCursor || scene.consumeTouchPress("dash");
    const jumpPressed =
      jumpUp || jumpSpace || jumpW || scene.consumeTouchPress("jump");

    let move = 0;
    if (left) move = -1;
    if (right) move = 1;

    if (move !== 0) {
      this.setFacing(move);
      const attackDrag = this.isAttacking ? 0.4 : 1;
      this.setVelocityX(move * PLAYER_CONFIG.speed * attackDrag);
    } else {
      this.setVelocityX(0);
    }

    if (jumpPressed && onGround && time > this.attackEnd - 120) {
      this.setVelocityY(-PLAYER_CONFIG.jumpVelocity);
      scene.soundFx.jump();
    }

    if (powerPressed) {
      this.tryPower(time);
    } else if (
      dashPressed &&
      onGround &&
      time > this.dashReady &&
      !this.isAttacking
    ) {
      this.startDash(time);
    } else if (attackPressed && time > this.attackReady) {
      this.performSlash(time);
    } else if (arcSlashPressed && time > this.arcSlashReady) {
      this.performArcSlash(time);
    }

    this.updateAnimation(time);
  }

  updateAnimation(time: number): void {
    if (this.dashUntil > time) return;
    if (this.isAttacking && time < this.attackEnd) return;

    this.isAttacking = false;

    const onGround = this.body.blocked.down || this.body.touching.down;

    if (!onGround) {
      if (this.body.velocity.y < -20) {
        this.play("player-jump", true);
      } else {
        this.play("player-fall", true);
      }
      return;
    }

    if (Math.abs(this.body.velocity.x) > 15) {
      this.play("player-run", true);
    } else {
      this.play("player-idle", true);
    }
  }

  startDash(time: number): void {
    this.dashStartedAt = time;
    this.dashUntil = time + PLAYER_CONFIG.dashDuration;
    this.dashReady = time + PLAYER_CONFIG.dashCooldown;
    this.invulnerableUntil = Math.max(
      this.invulnerableUntil,
      this.dashUntil + 80,
    );
    this.isAttacking = false;
    this.body.setAllowGravity(false);
    this.setVelocity(this.facing * PLAYER_CONFIG.dashSpeed, 0);
    this.play("player-roll", true);
    this.scene.soundFx.dash();
  }

  performSlash(time: number): void {
    this.isAttacking = true;
    this.attackEnd = time + 250;
    this.attackReady = time + PLAYER_CONFIG.attackCooldown;
    this.play("player-slash");
    this.scene.soundFx.slash();

    this.scene.time.delayedCall(95, () => {
      if (this.dead || !this.active || !this.scene.controlsEnabled) return;
      this.scene.resolvePlayerSlash();
    });
  }

  performArcSlash(time: number): void {
    this.isAttacking = true;
    this.attackEnd = time + 300;
    this.arcSlashReady = time + PLAYER_CONFIG.arcSlashCooldown;
    this.attackReady = time + PLAYER_CONFIG.arcSlashCooldown;
    this.play("player-cast");

    this.scene.time.delayedCall(100, () => {
      if (this.dead || !this.active || !this.scene.controlsEnabled) return;
      this.scene.spawnArcSlash(
        this.body.center.x + this.facing * 22,
        this.body.center.y - 10,
        this.facing,
      );
    });
  }

  addPower(amount: number): void {
    if (this.dead || amount <= 0) return;

    const next = Math.min(this.maxPower, this.power + amount);
    if (next === this.power) return;

    this.power = next;
    this.scene.emitHud();
  }

  clearPowerTimers(): void {
    for (const timer of this.powerTimers) {
      timer.remove(false);
    }
    this.powerTimers = [];
  }

  tryPower(time: number): void {
    if (this.dead || this.isPowerAttacking) return;

    if (this.power < this.maxPower) {
      this.scene.powerDenied();
      return;
    }

    this.startPower(time);
  }

  startPower(time: number): void {
    this.power = 0;
    this.isPowerAttacking = true;
    this.powerEnd = time + PLAYER_CONFIG.powerDuration;
    this.powerInvulnUntil = time + PLAYER_CONFIG.powerInvuln;
    this.isAttacking = false;
    this.attackEnd = 0;
    this.attackReady = time + PLAYER_CONFIG.powerDuration;
    this.arcSlashReady = time + PLAYER_CONFIG.powerDuration;

    this.body.setAllowGravity(true);

    this.setVelocityX(this.facing * (PLAYER_CONFIG.powerLunge / 0.25));
    this.play("player-power");
    this.scene.soundFx.power();
    this.scene.onPowerStart(this);
    this.scene.emitHud();

    this.scene.time.delayedCall(250, () => {
      if (this.active && this.isPowerAttacking) this.setVelocityX(0);
    });

    this.clearPowerTimers();
    this.powerTimers = PLAYER_CONFIG.powerHitDelays.map((delay, index) =>
      this.scene.time.delayedCall(delay, () => {
        if (
          this.dead ||
          !this.isPowerAttacking ||
          !this.scene.controlsEnabled
        ) {
          return;
        }
        this.scene.resolvePowerHit(index);
      }),
    );
  }

  isInvulnerable(time: number): boolean {
    return time < this.invulnerableUntil || time < this.powerInvulnUntil;
  }

  takeDamage(amount: number, sourceX: number): boolean {
    const now = this.scene.time.now;
    if (this.dead) return false;

    if (now < this.powerInvulnUntil) return false;

    if (now < this.invulnerableUntil) {
      if (this.dashStartedAt > 0 && now - this.dashStartedAt <= 150) {
        this.scene.onPerfectDodge();
      }
      return false;
    }

    this.hp = Math.max(0, this.hp - amount);
    this.invulnerableUntil = now + PLAYER_CONFIG.invulnerableMs;
    this.isAttacking = false;
    this.attackEnd = 0;
    this.addPower(PLAYER_CONFIG.powerGain.damage);

    this.scene.soundFx.hit();
    this.scene.cameras.main.shake(110, 0.006);
    this.scene.showDamage(this.x, this.y - 34, amount, "#ff6b9d");
    this.scene.emitHud();

    const push = this.x < sourceX ? -1 : 1;
    this.setVelocity(push * 260, -260);

    this.setTint(0xff6b6b);
    this.scene.time.delayedCall(120, () => {
      if (this.active && !this.dead) this.clearTint();
    });

    this.scene.tweens.add({
      targets: this,
      alpha: 0.25,
      duration: 80,
      yoyo: true,
      repeat: 5,
      onComplete: () => {
        if (this.active) this.setAlpha(1);
      },
    });

    if (this.hp <= 0) this.die();

    return true;
  }

  die(): void {
    if (this.dead) return;

    this.dead = true;
    this.isAttacking = false;
    this.isPowerAttacking = false;
    this.powerEnd = 0;
    this.powerInvulnUntil = 0;
    this.clearPowerTimers();
    this.setVelocity(0, 0);
    this.body.enable = false;
    this.setAlpha(1);
    this.clearTint();
    this.play("player-death");
    this.scene.tweens.add({
      targets: this.shadow,
      alpha: 0,
      duration: 500,
    });
    this.scene.onPlayerDeath();
  }

  reset(x: number, y: number): void {
    this.dead = false;
    this.hp = this.maxHp;
    this.isAttacking = false;
    this.attackEnd = 0;
    this.attackReady = 0;
    this.arcSlashReady = 0;
    this.dashUntil = 0;
    this.dashReady = 0;
    this.dashStartedAt = 0;
    this.invulnerableUntil = 0;

    this.power = 0;
    this.isPowerAttacking = false;
    this.powerEnd = 0;
    this.powerInvulnUntil = 0;
    this.clearPowerTimers();

    this.body.enable = true;
    this.body.setAllowGravity(true);
    this.setAlpha(1);
    this.clearTint();
    this.setFacing(1);
    this.setPosition(x, y);
    this.body.reset(x, y);
    this.setVelocity(0, 0);
    this.play("player-idle", true);
    this.shadow.setAlpha(0.45);
  }
}
