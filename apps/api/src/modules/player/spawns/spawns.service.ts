import type { MapSpawnDto, MapSpawnsResponse } from "@fresher/contracts";
import type { Result } from "@/shared/result.js";
import type { SpawnsRepository } from "./spawns.repository.js";

export type { MapSpawnDto, MapSpawnsResponse } from "@fresher/contracts";

export type SpawnsError = {
  type: "EVENT_NOT_FOUND";
  eventId: string;
};

export interface GetMapSpawnsInput {
  eventId: string;
  mapKey?: string | undefined;
}

export interface SpawnsServiceDeps {
  repo: SpawnsRepository;
}

export const createSpawnsService = ({ repo }: SpawnsServiceDeps) => {
  const getMapSpawns = async (
    input: GetMapSpawnsInput,
  ): Promise<Result<MapSpawnsResponse, SpawnsError>> => {
    const event = await repo.findEventById(input.eventId);

    if (!event) {
      return {
        ok: false,
        error: { type: "EVENT_NOT_FOUND", eventId: input.eventId },
      };
    }

    const rows = await repo.findActiveSpawns({
      eventId: input.eventId,
      mapKey: input.mapKey,
    });

    const spawns: MapSpawnDto[] = rows.map((row) => {
      return {
        itemSpawnId: row.id,
        mapKey: row.mapKey,
        x: row.x,
        y: row.y,
        itemType: row.itemDefinition.itemType,
        iconKey: row.itemDefinition.iconKey,
        hint: row.hint,
        isClaimed: Boolean(row.artifactClaims.length),
      };
    });

    return {
      ok: true,
      data: {
        eventId: input.eventId,
        spawns,
      },
    };
  };

  return {
    getMapSpawns,
  };
};

export type SpawnsService = ReturnType<typeof createSpawnsService>;
