import { useEffect, useRef } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { EmptyState } from "@/shared/ui";
import { useSelectedEventStore } from "@/features/admin/stores/selectedEvent";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import {
  useArtifactClaimsList,
  useBossEncountersList,
  useScoreTransactionsList,
} from "@/features/admin/audit/hooks";
import type {
  AuditSearchParams,
  AuditTab,
} from "@/features/admin/audit/search";
import type { BossEncounterStatus, ScoreSourceType } from "@/shared/types/domain";
import { PageHeader } from "../components/PageHeader";
import { AuditTabs } from "./AuditTabs";
import { ScoreTransactionsView } from "./ScoreTransactionsView";
import { ArtifactClaimsView } from "./ArtifactClaimsView";
import { BossEncountersView } from "./BossEncountersView";

const PAGE_SIZE = 20;
const FILTER_DEBOUNCE_MS = 300;

export function AuditPage() {
  const { selectedEventId } = useSelectedEventStore();
  const search = useSearch({ from: "/admin/authed/audit" });
  const navigate = useNavigate();

  const tab = search.tab;
  const page = search.page;


  const prevEventIdRef = useRef<string | null>(selectedEventId);
  useEffect(() => {
    if (prevEventIdRef.current !== selectedEventId) {
      prevEventIdRef.current = selectedEventId;
      navigate({
        to: "/admin/audit",
        search: { tab: "score-transactions", page: 1 },
        replace: true,
      });
    }
  }, [selectedEventId, navigate]);


  const debouncedParticipantId = useDebouncedValue(
    search.participantId ?? "",
    FILTER_DEBOUNCE_MS,
  );
  const debouncedIdempotencyKey = useDebouncedValue(
    search.idempotencyKey ?? "",
    FILTER_DEBOUNCE_MS,
  );

  const enabled = !!selectedEventId;

  const scoreTxQuery = useScoreTransactionsList(
    {
      eventId: selectedEventId ?? "",
      page,
      pageSize: PAGE_SIZE,
      participantId: debouncedParticipantId || undefined,
      sourceType: search.sourceType,
      idempotencyKey: debouncedIdempotencyKey || undefined,
    },
    enabled && tab === "score-transactions",
  );

  const artifactQuery = useArtifactClaimsList(
    {
      eventId: selectedEventId ?? "",
      page,
      pageSize: PAGE_SIZE,
    },
    enabled && tab === "artifact-claims",
  );

  const bossQuery = useBossEncountersList(
    {
      eventId: selectedEventId ?? "",
      page,
      pageSize: PAGE_SIZE,
      status: search.bossStatus,
    },
    enabled && tab === "boss-encounters",
  );

  function goTo(next: Partial<AuditSearchParams>, replace = true) {
    navigate({
      to: "/admin/audit",
      search: {
        tab: next.tab ?? search.tab,
        page: next.page ?? search.page,
        participantId:
          "participantId" in next ? next.participantId : search.participantId,
        sourceType: "sourceType" in next ? next.sourceType : search.sourceType,
        idempotencyKey:
          "idempotencyKey" in next
            ? next.idempotencyKey
            : search.idempotencyKey,
        bossStatus: "bossStatus" in next ? next.bossStatus : search.bossStatus,
      },
      replace,
    });
  }

  function switchTab(newTab: AuditTab) {
    navigate({
      to: "/admin/audit",
      search: { tab: newTab, page: 1 },
    });
  }

  function setPage(newPage: number) {
    goTo({ page: newPage });
  }

  function setScoreFilters(patch: {
    participantId?: string;
    sourceType?: ScoreSourceType | "ALL";
    idempotencyKey?: string;
  }) {
    const next: Partial<AuditSearchParams> = { page: 1 };
    if ("participantId" in patch) next.participantId = patch.participantId;
    if ("sourceType" in patch) {
      next.sourceType =
        patch.sourceType === "ALL" ? undefined : patch.sourceType;
    }
    if ("idempotencyKey" in patch) next.idempotencyKey = patch.idempotencyKey;
    goTo(next);
  }

  function setBossStatus(status: BossEncounterStatus | "ALL") {
    goTo({ page: 1, bossStatus: status === "ALL" ? undefined : status });
  }

  function clearScoreFilters() {
    goTo({
      page: 1,
      participantId: undefined,
      sourceType: undefined,
      idempotencyKey: undefined,
    });
  }



  function handleParticipantClick(participantId: string) {
    navigate({
      to: "/admin/audit",
      search: {
        tab: "score-transactions",
        page: 1,
        participantId,
      },
    });
  }

  if (!selectedEventId) {
    return (
      <div>
        <PageHeader title="Audit" description="Pick an event first." />
        <div className="mt-6">
          <EmptyState
            title="No event selected"
            description="Audit views are event-scoped. Select an event from the top bar to inspect its activity."
          />
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Audit"
        description="Read-only views of every score transaction, artifact claim, and boss encounter in this event."
      />
      <AuditTabs tab={tab} onTabChange={switchTab} />

      {tab === "score-transactions" && (
        <ScoreTransactionsView
          query={scoreTxQuery}
          participantId={search.participantId ?? ""}
          sourceType={search.sourceType ?? "ALL"}
          idempotencyKey={search.idempotencyKey ?? ""}
          onFilterChange={setScoreFilters}
          onPageChange={setPage}
          onParticipantClick={handleParticipantClick}
          onClearFilters={clearScoreFilters}
        />
      )}

      {tab === "artifact-claims" && (
        <ArtifactClaimsView
          query={artifactQuery}
          onPageChange={setPage}
          onParticipantClick={handleParticipantClick}
        />
      )}

      {tab === "boss-encounters" && (
        <BossEncountersView
          query={bossQuery}
          bossStatus={search.bossStatus ?? "ALL"}
          onStatusChange={setBossStatus}
          onPageChange={setPage}
          onParticipantClick={handleParticipantClick}
        />
      )}
    </div>
  );
}
