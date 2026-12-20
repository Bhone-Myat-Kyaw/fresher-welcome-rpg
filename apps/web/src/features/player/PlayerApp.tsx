import { QueryProvider } from "@/app/providers/QueryProvider";
import { EVENT_ID } from "./constants";
import { JoinScreen } from "./JoinScreen";
import { LoadingScreen } from "./LoadingScreen";
import { PlayerWorld } from "./PlayerWorld";
import { useSessionBoot } from "./hooks/useSessionBoot";

export function PlayerApp() {
  return (
    <QueryProvider>
      <PlayerAppContent />
    </QueryProvider>
  );
}

function PlayerAppContent() {
  const {
    bootPhase,
    participant,
    session,
    formError,
    isSubmitting,
    join,
    markWorldReady,
    handleWorldLoadFailure,
  } = useSessionBoot();

  if (bootPhase === "CHECKING_SESSION") {
    return <LoadingScreen message="Checking saved campus pass..." />;
  }

  if (bootPhase === "NEEDS_JOIN" || !session || !participant) {
    return (
      <JoinScreen
        error={formError}
        isSubmitting={isSubmitting}
        onSubmit={join}
      />
    );
  }

  return (
    <PlayerWorld
      key={session.id}
      eventId={EVENT_ID}
      participant={participant}
      session={session}
      onWorldReady={markWorldReady}
      onWorldLoadFailure={handleWorldLoadFailure}
    />
  );
}

export default PlayerApp;
