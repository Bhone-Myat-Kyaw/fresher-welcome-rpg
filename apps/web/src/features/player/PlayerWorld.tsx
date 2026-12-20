import { Suspense, lazy } from "react";
import type { ParticipantDto, SessionDto } from "@/shared/api/endpoints";
import { LoadingScreen } from "./LoadingScreen";
import { useHeartbeat } from "./hooks/useHeartbeat";
import { useWorldBootstrap } from "./hooks/useWorldBootstrap";

const PlayerGame = lazy(() =>
  import("./PlayerGame").then((m) => ({ default: m.PlayerGame })),
);

interface PlayerWorldProps {
  eventId: string;
  participant: ParticipantDto;
  session: SessionDto;
  onWorldReady: () => void;
  onWorldLoadFailure: (error: unknown) => void;
}

export function PlayerWorld({
  eventId,
  participant,
  session,
  onWorldReady,
  onWorldLoadFailure,
}: PlayerWorldProps) {
  const { heartbeatError } = useHeartbeat({
    sessionId: session.id,
    intervalMs: session.heartbeatIntervalMs,
  });
  const world = useWorldBootstrap({
    eventId,
    sessionId: session.id,
    onReady: onWorldReady,
    onError: onWorldLoadFailure,
  });

  if (!world.data) {
    return <LoadingScreen message="Loading Beginning Fields..." />;
  }

  return (
    <Suspense fallback={<LoadingScreen message="Preparing game engine..." />}>
      <PlayerGame
        eventId={eventId}
        participant={participant}
        session={session}
        world={world.data}
        heartbeatError={heartbeatError}
      />
    </Suspense>
  );
}
