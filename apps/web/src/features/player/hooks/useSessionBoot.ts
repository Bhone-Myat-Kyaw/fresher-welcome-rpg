import { useCallback, useEffect, useRef, useState } from "react";
import {
  joinSession,
  resumeSession,
  type CharacterPreset,
  type ParticipantDto,
  type SessionDto,
} from "@/shared/api/endpoints";
import { ApiError } from "@/shared/api/ApiError";
import {
  getApiErrorMessage,
  isSessionExpiredError,
  setSessionExpiredHandler,
} from "@/shared/api/client";
import { EVENT_ID } from "../constants";
import {
  clearStoredCredentials,
  readStoredCredentials,
  storeCredentials,
} from "../storage";
import type { BootPhase } from "../types";

export interface JoinSessionInput {
  displayName: string;
  admissionId: string;
  characterPreset: CharacterPreset;
}

export interface UseSessionBootResult {
  bootPhase: BootPhase;
  participant: ParticipantDto | null;
  session: SessionDto | null;
  formError: string | null;
  isSubmitting: boolean;
  join: (input: JoinSessionInput) => Promise<void>;
  markWorldReady: () => void;
  handleWorldLoadFailure: (error: unknown) => void;
}

export function useSessionBoot(): UseSessionBootResult {
  const [bootPhase, setBootPhase] = useState<BootPhase>(() =>
    readStoredCredentials() ? "CHECKING_SESSION" : "NEEDS_JOIN",
  );
  const [participant, setParticipant] = useState<ParticipantDto | null>(null);
  const [session, setSession] = useState<SessionDto | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const resumeAttemptedRef = useRef(false);
  const recoveringRef = useRef(false);

  const recoverFromInvalidSession = useCallback(async () => {
    if (recoveringRef.current) return;
    recoveringRef.current = true;

    setFormError(null);
    setParticipant(null);
    setSession(null);
    setBootPhase("CHECKING_SESSION");

    try {
      const creds = readStoredCredentials();
      if (!creds) {
        setFormError("Your session has expired. Please join again.");
        setBootPhase("NEEDS_JOIN");
        return;
      }

      try {
        const data = await resumeSession({
          participantId: creds.participantId,
          recoveryToken: creds.recoveryToken,
        });

        setFormError(null);
        setParticipant(data.participant);
        setSession(data.session);
        setBootPhase("LOADING_WORLD");
      } catch (error) {
        if (
          error instanceof ApiError &&
          (error.status === 401 || error.status === 404)
        ) {
          clearStoredCredentials();
        }
        setFormError(getApiErrorMessage(error, "Unable to resume session."));
        setBootPhase("NEEDS_JOIN");
      }
    } finally {
      recoveringRef.current = false;
    }
  }, []);


  useEffect(() => {
    return setSessionExpiredHandler(() => {
      if (recoveringRef.current) return;
      void recoverFromInvalidSession();
    });
  }, [recoverFromInvalidSession]);


  useEffect(() => {
    if (resumeAttemptedRef.current) return;
    resumeAttemptedRef.current = true;

    const creds = readStoredCredentials();
    if (!creds) return;

    void (async () => {
      try {
        const data = await resumeSession({
          participantId: creds.participantId,
          recoveryToken: creds.recoveryToken,
        });

        setParticipant(data.participant);
        setSession(data.session);
        setBootPhase("LOADING_WORLD");
      } catch (error) {
        if (
          error instanceof ApiError &&
          (error.status === 401 || error.status === 404)
        ) {
          clearStoredCredentials();
        } else {
          setFormError(getApiErrorMessage(error, "Unable to resume session."));
        }
        setBootPhase("NEEDS_JOIN");
      }
    })();
  }, []);

  const join = useCallback(async (input: JoinSessionInput) => {
    const trimmedName = input.displayName.trim();
    if (!trimmedName) {
      setFormError("Please enter a display name.");
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    const trimmedAdmission = input.admissionId.trim();
    try {
      const data = await joinSession({
        eventId: EVENT_ID,
        displayName: trimmedName,
        characterPreset: input.characterPreset,
        ...(trimmedAdmission ? { admissionId: trimmedAdmission } : {}),
      });

      storeCredentials({
        participantId: data.participant.id,
        recoveryToken: data.recoveryToken,
      });
      setParticipant(data.participant);
      setSession(data.session);
      setBootPhase("LOADING_WORLD");
    } catch (error) {
      setFormError(getApiErrorMessage(error, "Unable to join event."));
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  const markWorldReady = useCallback(() => {
    setBootPhase("READY");
  }, []);

  const handleWorldLoadFailure = useCallback((error: unknown) => {
    if (isSessionExpiredError(error)) return;
    setFormError(getApiErrorMessage(error, "Unable to load the event."));
    setParticipant(null);
    setSession(null);
    setBootPhase("NEEDS_JOIN");
  }, []);

  return {
    bootPhase,
    participant,
    session,
    formError,
    isSubmitting,
    join,
    markWorldReady,
    handleWorldLoadFailure,
  };
}
