export type {
  AdminLiveActivityFrame,
  AdminLiveFrameArtifactClaimed as LiveFrameArtifactClaimed,
  AdminLiveFrameConnected as LiveFrameConnected,
  AdminLiveFrameError as LiveFrameError,
  AdminLiveFrameEventStatusChanged as LiveFrameEventStatusChanged,
  AdminLiveFrameHeartbeat as LiveFrameHeartbeat,
  AdminLiveFrameScoreUpdated as LiveFrameScoreUpdated,
  AdminLiveFrameSessionEnded as LiveFrameSessionEnded,
  AdminLiveFrameSessionStarted as LiveFrameSessionStarted,
  AdminLiveStats as LiveStats,
  AdminLiveFrame as LiveFrame,
} from "@fresher/contracts";

import type { AdminLiveActivityFrame } from "@fresher/contracts";


export type ActivityItem = {
  id: string; 
  receivedAt: string; 
  frame: AdminLiveActivityFrame;
};
