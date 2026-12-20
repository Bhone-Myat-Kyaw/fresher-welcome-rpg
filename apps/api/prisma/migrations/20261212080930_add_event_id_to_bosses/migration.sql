/*
  Warnings:

  - Added the required column `event_id` to the `bosses` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "bosses" ADD COLUMN     "event_id" UUID NOT NULL;

-- CreateIndex
CREATE INDEX "bosses_event_id_idx" ON "bosses"("event_id");

-- AddForeignKey
ALTER TABLE "bosses" ADD CONSTRAINT "bosses_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;
