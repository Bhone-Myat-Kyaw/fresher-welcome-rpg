-- AlterTable
ALTER TABLE "item_definitions" ADD COLUMN     "event_id" UUID NOT NULL DEFAULT '11111111-1111-4111-8111-111111111111',
ADD COLUMN     "icon_key" TEXT NOT NULL DEFAULT 'default_icon';

-- AlterTable
ALTER TABLE "item_spawns" ADD COLUMN     "event_id" UUID NOT NULL DEFAULT '11111111-1111-4111-8111-111111111111',
ADD COLUMN     "hint" TEXT NOT NULL DEFAULT 'Something is hidden nearby...';
