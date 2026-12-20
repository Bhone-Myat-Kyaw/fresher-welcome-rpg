import { EventEmitter } from "node:events";
import type { AdminEventStatsDto, AdminLiveFrame } from "@fresher/contracts";

export type AdminEventStatsSnapshot = AdminEventStatsDto;
export type { AdminLiveFrame } from "@fresher/contracts";

export const formatSseFrame = (frame: AdminLiveFrame): string => {
  return `event: ${frame.type}\ndata: ${JSON.stringify(frame)}\n\n`;
};

const SCORE_THROTTLE_MS = 500;

export const createAdminLiveBus = ({
  now = () => Date.now(),
}: {
  now?: () => number;
} = {}) => {
  const emitter = new EventEmitter();
  emitter.setMaxListeners(0);

  const lastScoreEmitByParticipant = new Map<string, number>();

  const publish = (eventId: string, frame: AdminLiveFrame): void => {
    if (frame.type === "SCORE_UPDATED") {
      const participantId = frame.eventParticipantId;
      const currentMs = now();
      const lastMs = lastScoreEmitByParticipant.get(participantId) ?? 0;

      if (currentMs - lastMs < SCORE_THROTTLE_MS) {
        return;
      }
      lastScoreEmitByParticipant.set(participantId, currentMs);
    }

    emitter.emit(`event:${eventId}`, frame);
  };

  const subscribe = (
    eventId: string,
    listener: (frame: AdminLiveFrame) => void,
  ): (() => void) => {
    const channel = `event:${eventId}`;
    emitter.on(channel, listener);

    return () => {
      emitter.off(channel, listener);
    };
  };

  return { publish, subscribe };
};

export type AdminLiveBus = ReturnType<typeof createAdminLiveBus>;
