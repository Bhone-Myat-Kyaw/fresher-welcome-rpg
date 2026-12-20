-- AlterTable
ALTER TABLE "item_definitions" ALTER COLUMN "event_id" DROP DEFAULT,
ALTER COLUMN "icon_key" DROP DEFAULT;

-- AlterTable
ALTER TABLE "item_spawns" ALTER COLUMN "event_id" DROP DEFAULT;
