-- CreateEnum
CREATE TYPE "EventStatus" AS ENUM ('DRAFT', 'ACTIVE', 'ENDED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "PrizeAwardStatus" AS ENUM ('PENDING', 'VERIFIED', 'CLAIMED', 'FORFEITED');

-- CreateEnum
CREATE TYPE "ItemType" AS ENUM ('NORMAL', 'ARTIFACT');

-- CreateEnum
CREATE TYPE "ScoreSourceType" AS ENUM ('ITEM_COLLECTION', 'ARTIFACT_CLAIM', 'BOSS_REWARD');

-- CreateEnum
CREATE TYPE "BossEncounterStatus" AS ENUM ('IN_PROGRESS', 'WON', 'QUIT');

-- CreateEnum
CREATE TYPE "BossAttemptResult" AS ENUM ('WIN', 'LOSS', 'QUIT');

-- CreateTable
CREATE TABLE "events" (
    "id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "starts_at" TIMESTAMP(3) NOT NULL,
    "ends_at" TIMESTAMP(3) NOT NULL,
    "status" "EventStatus" NOT NULL DEFAULT 'DRAFT',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "event_participants" (
    "id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "display_name" VARCHAR(50) NOT NULL,
    "admission_id" VARCHAR(50),
    "character_preset" VARCHAR(50) NOT NULL,
    "score_total" INTEGER NOT NULL DEFAULT 0,
    "joined_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "event_participants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "participant_credentials" (
    "id" UUID NOT NULL,
    "event_participant_id" UUID NOT NULL,
    "recovery_token_hash" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoked_at" TIMESTAMP(3),

    CONSTRAINT "participant_credentials_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "game_sessions" (
    "id" UUID NOT NULL,
    "event_participant_id" UUID NOT NULL,
    "last_seen_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "game_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "event_prizes" (
    "id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "rank" INTEGER NOT NULL,
    "prize_name" VARCHAR(120) NOT NULL,

    CONSTRAINT "event_prizes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "event_leaderboard_snapshots" (
    "id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "event_participant_id" UUID,
    "display_name" VARCHAR(50) NOT NULL,
    "final_score" INTEGER NOT NULL,
    "final_rank" INTEGER NOT NULL,
    "captured_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "event_leaderboard_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "event_prize_awards" (
    "id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "leaderboard_snapshot_id" UUID NOT NULL,
    "event_prize_id" UUID NOT NULL,
    "winner_real_name" VARCHAR(120),
    "prize_name" VARCHAR(120) NOT NULL,
    "status" "PrizeAwardStatus" NOT NULL DEFAULT 'PENDING',
    "verified_at" TIMESTAMP(3),
    "claimed_at" TIMESTAMP(3),

    CONSTRAINT "event_prize_awards_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "item_definitions" (
    "id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "item_type" "ItemType" NOT NULL,
    "description" TEXT NOT NULL,
    "points" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "item_definitions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "item_spawns" (
    "id" UUID NOT NULL,
    "item_definition_id" UUID NOT NULL,
    "map_key" VARCHAR(100) NOT NULL,
    "x" DECIMAL(10,2) NOT NULL,
    "y" DECIMAL(10,2) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "item_spawns_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "participant_item_collections" (
    "id" UUID NOT NULL,
    "event_participant_id" UUID NOT NULL,
    "item_spawn_id" UUID NOT NULL,
    "collected_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "participant_item_collections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "artifact_claims" (
    "id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "event_participant_id" UUID NOT NULL,
    "item_spawn_id" UUID NOT NULL,
    "claimed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "artifact_claims_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "participant_inventory" (
    "id" UUID NOT NULL,
    "event_participant_id" UUID NOT NULL,
    "item_definition_id" UUID NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "participant_inventory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "score_transactions" (
    "id" UUID NOT NULL,
    "event_participant_id" UUID NOT NULL,
    "source_type" "ScoreSourceType" NOT NULL,
    "source_id" UUID NOT NULL,
    "idempotency_key" VARCHAR(120) NOT NULL,
    "points" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "score_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bosses" (
    "id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "minimum_score" INTEGER NOT NULL DEFAULT 0,
    "minimum_artifact_count" INTEGER NOT NULL DEFAULT 0,
    "reward_points" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "bosses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "boss_encounters" (
    "id" UUID NOT NULL,
    "event_participant_id" UUID NOT NULL,
    "boss_id" UUID NOT NULL,
    "status" "BossEncounterStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" TIMESTAMP(3),

    CONSTRAINT "boss_encounters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "boss_attempts" (
    "id" UUID NOT NULL,
    "boss_encounter_id" UUID NOT NULL,
    "attempt_number" INTEGER NOT NULL,
    "result" "BossAttemptResult",
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" TIMESTAMP(3),

    CONSTRAINT "boss_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "boss_encounter_items" (
    "id" UUID NOT NULL,
    "encounter_id" UUID NOT NULL,
    "item_definition_id" UUID NOT NULL,
    "quantity" INTEGER NOT NULL,

    CONSTRAINT "boss_encounter_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "participant_boss_rewards" (
    "id" UUID NOT NULL,
    "event_participant_id" UUID NOT NULL,
    "boss_id" UUID NOT NULL,
    "points_awarded" INTEGER NOT NULL,
    "awarded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "participant_boss_rewards_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "events_status_idx" ON "events"("status");

-- CreateIndex
CREATE INDEX "event_participants_event_id_score_total_idx" ON "event_participants"("event_id", "score_total" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "event_participants_event_id_display_name_key" ON "event_participants"("event_id", "display_name");

-- CreateIndex
CREATE INDEX "participant_credentials_event_participant_id_idx" ON "participant_credentials"("event_participant_id");

-- CreateIndex
CREATE INDEX "game_sessions_expires_at_idx" ON "game_sessions"("expires_at");

-- CreateIndex
CREATE INDEX "game_sessions_event_participant_id_idx" ON "game_sessions"("event_participant_id");

-- CreateIndex
CREATE UNIQUE INDEX "event_prizes_event_id_rank_key" ON "event_prizes"("event_id", "rank");

-- CreateIndex
CREATE UNIQUE INDEX "event_leaderboard_snapshots_event_participant_id_key" ON "event_leaderboard_snapshots"("event_participant_id");

-- CreateIndex
CREATE INDEX "event_leaderboard_snapshots_event_id_final_rank_idx" ON "event_leaderboard_snapshots"("event_id", "final_rank");

-- CreateIndex
CREATE UNIQUE INDEX "event_prize_awards_leaderboard_snapshot_id_key" ON "event_prize_awards"("leaderboard_snapshot_id");

-- CreateIndex
CREATE INDEX "event_prize_awards_event_id_status_idx" ON "event_prize_awards"("event_id", "status");

-- CreateIndex
CREATE INDEX "item_spawns_map_key_is_active_idx" ON "item_spawns"("map_key", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "participant_item_collections_event_participant_id_item_spaw_key" ON "participant_item_collections"("event_participant_id", "item_spawn_id");

-- CreateIndex
CREATE UNIQUE INDEX "artifact_claims_event_id_item_spawn_id_key" ON "artifact_claims"("event_id", "item_spawn_id");

-- CreateIndex
CREATE UNIQUE INDEX "participant_inventory_event_participant_id_item_definition__key" ON "participant_inventory"("event_participant_id", "item_definition_id");

-- CreateIndex
CREATE UNIQUE INDEX "score_transactions_idempotency_key_key" ON "score_transactions"("idempotency_key");

-- CreateIndex
CREATE INDEX "score_transactions_event_participant_id_idx" ON "score_transactions"("event_participant_id");

-- CreateIndex
CREATE INDEX "boss_encounters_event_participant_id_status_idx" ON "boss_encounters"("event_participant_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "boss_attempts_boss_encounter_id_attempt_number_key" ON "boss_attempts"("boss_encounter_id", "attempt_number");

-- CreateIndex
CREATE UNIQUE INDEX "boss_encounter_items_encounter_id_item_definition_id_key" ON "boss_encounter_items"("encounter_id", "item_definition_id");

-- CreateIndex
CREATE UNIQUE INDEX "participant_boss_rewards_event_participant_id_boss_id_key" ON "participant_boss_rewards"("event_participant_id", "boss_id");

-- AddForeignKey
ALTER TABLE "event_participants" ADD CONSTRAINT "event_participants_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "participant_credentials" ADD CONSTRAINT "participant_credentials_event_participant_id_fkey" FOREIGN KEY ("event_participant_id") REFERENCES "event_participants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_sessions" ADD CONSTRAINT "game_sessions_event_participant_id_fkey" FOREIGN KEY ("event_participant_id") REFERENCES "event_participants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "event_prizes" ADD CONSTRAINT "event_prizes_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "event_leaderboard_snapshots" ADD CONSTRAINT "event_leaderboard_snapshots_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "event_leaderboard_snapshots" ADD CONSTRAINT "event_leaderboard_snapshots_event_participant_id_fkey" FOREIGN KEY ("event_participant_id") REFERENCES "event_participants"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "event_prize_awards" ADD CONSTRAINT "event_prize_awards_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "event_prize_awards" ADD CONSTRAINT "event_prize_awards_leaderboard_snapshot_id_fkey" FOREIGN KEY ("leaderboard_snapshot_id") REFERENCES "event_leaderboard_snapshots"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "event_prize_awards" ADD CONSTRAINT "event_prize_awards_event_prize_id_fkey" FOREIGN KEY ("event_prize_id") REFERENCES "event_prizes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "item_spawns" ADD CONSTRAINT "item_spawns_item_definition_id_fkey" FOREIGN KEY ("item_definition_id") REFERENCES "item_definitions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "participant_item_collections" ADD CONSTRAINT "participant_item_collections_event_participant_id_fkey" FOREIGN KEY ("event_participant_id") REFERENCES "event_participants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "participant_item_collections" ADD CONSTRAINT "participant_item_collections_item_spawn_id_fkey" FOREIGN KEY ("item_spawn_id") REFERENCES "item_spawns"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "artifact_claims" ADD CONSTRAINT "artifact_claims_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "artifact_claims" ADD CONSTRAINT "artifact_claims_event_participant_id_fkey" FOREIGN KEY ("event_participant_id") REFERENCES "event_participants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "artifact_claims" ADD CONSTRAINT "artifact_claims_item_spawn_id_fkey" FOREIGN KEY ("item_spawn_id") REFERENCES "item_spawns"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "participant_inventory" ADD CONSTRAINT "participant_inventory_event_participant_id_fkey" FOREIGN KEY ("event_participant_id") REFERENCES "event_participants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "participant_inventory" ADD CONSTRAINT "participant_inventory_item_definition_id_fkey" FOREIGN KEY ("item_definition_id") REFERENCES "item_definitions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "score_transactions" ADD CONSTRAINT "score_transactions_event_participant_id_fkey" FOREIGN KEY ("event_participant_id") REFERENCES "event_participants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "boss_encounters" ADD CONSTRAINT "boss_encounters_event_participant_id_fkey" FOREIGN KEY ("event_participant_id") REFERENCES "event_participants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "boss_encounters" ADD CONSTRAINT "boss_encounters_boss_id_fkey" FOREIGN KEY ("boss_id") REFERENCES "bosses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "boss_attempts" ADD CONSTRAINT "boss_attempts_boss_encounter_id_fkey" FOREIGN KEY ("boss_encounter_id") REFERENCES "boss_encounters"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "boss_encounter_items" ADD CONSTRAINT "boss_encounter_items_encounter_id_fkey" FOREIGN KEY ("encounter_id") REFERENCES "boss_encounters"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "boss_encounter_items" ADD CONSTRAINT "boss_encounter_items_item_definition_id_fkey" FOREIGN KEY ("item_definition_id") REFERENCES "item_definitions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "participant_boss_rewards" ADD CONSTRAINT "participant_boss_rewards_event_participant_id_fkey" FOREIGN KEY ("event_participant_id") REFERENCES "event_participants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "participant_boss_rewards" ADD CONSTRAINT "participant_boss_rewards_boss_id_fkey" FOREIGN KEY ("boss_id") REFERENCES "bosses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Custom partial unique indexes
CREATE UNIQUE INDEX "unique_student_per_event"
ON "event_participants" ("event_id", "admission_id")
WHERE "admission_id" IS NOT NULL;

CREATE UNIQUE INDEX "one_active_credential_per_participant"
ON "participant_credentials" ("event_participant_id")
WHERE "revoked_at" IS NULL;