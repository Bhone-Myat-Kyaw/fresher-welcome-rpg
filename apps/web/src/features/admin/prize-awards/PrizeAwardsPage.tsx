import { useState } from "react";
import type { AdminPrizeAward } from "@/shared/types/domain";
import { useSelectedEventStore } from "@/features/admin/stores/selectedEvent";
import {
  usePrizeAwardsList,
  useTransitionPrizeAward,
} from "@/features/admin/prize-awards/hooks";

import { PrizeAwardsView, type PrizeAwardsFilter } from "./PrizeAwardsView";
import { PrizeAwardVerifyDialog } from "./PrizeAwardVerifyDialog";
import {
  PrizeAwardTransitionDialog,
  type PrizeAwardTerminalTransition,
} from "./PrizeAwardTransitionDialog";

const PAGE_SIZE = 20;

export function PrizeAwardsPage() {
  const { selectedEventId } = useSelectedEventStore();

  const [filter, setFilter] = useState<PrizeAwardsFilter>({
    status: "PENDING",
    page: 1,
  });


  const [prevEventId, setPrevEventId] = useState(selectedEventId);
  if (prevEventId !== selectedEventId) {
    setPrevEventId(selectedEventId);
    setFilter({ status: "PENDING", page: 1 });
  }

  const [verifyTarget, setVerifyTarget] = useState<AdminPrizeAward | null>(
    null,
  );
  const [terminalTarget, setTerminalTarget] = useState<{
    award: AdminPrizeAward;
    status: PrizeAwardTerminalTransition;
  } | null>(null);


  const [prevEventIdForDialogs, setPrevEventIdForDialogs] =
    useState(selectedEventId);
  if (prevEventIdForDialogs !== selectedEventId) {
    setPrevEventIdForDialogs(selectedEventId);
    setVerifyTarget(null);
    setTerminalTarget(null);
  }

  const query = usePrizeAwardsList(
    {
      eventId: selectedEventId ?? "",
      page: filter.page,
      pageSize: PAGE_SIZE,
      status: filter.status === "ALL" ? undefined : filter.status,
    },
    !!selectedEventId,
  );

  const transitionMutation = useTransitionPrizeAward();

  function handleVerifyConfirm(winnerRealName: string) {
    if (!verifyTarget) return;
    transitionMutation.mutate(
      { id: verifyTarget.id, status: "VERIFIED", winnerRealName },
      { onSettled: () => setVerifyTarget(null) },
    );
  }

  function handleTerminalConfirm() {
    if (!terminalTarget) return;
    transitionMutation.mutate(
      { id: terminalTarget.award.id, status: terminalTarget.status },
      { onSettled: () => setTerminalTarget(null) },
    );
  }

  return (
    <>
      <PrizeAwardsView
        query={query}
        filter={filter}
        onFilterChange={setFilter}
        hasSelectedEvent={!!selectedEventId}
        onVerifyClick={setVerifyTarget}
        onClaimClick={(award) =>
          setTerminalTarget({ award, status: "CLAIMED" })
        }
        onForfeitClick={(award) =>
          setTerminalTarget({ award, status: "FORFEITED" })
        }
      />

      <PrizeAwardVerifyDialog
        award={verifyTarget}
        isPending={transitionMutation.isPending}
        onCancel={() => setVerifyTarget(null)}
        onConfirm={handleVerifyConfirm}
      />

      <PrizeAwardTransitionDialog
        award={terminalTarget?.award ?? null}
        target={terminalTarget?.status ?? null}
        isPending={transitionMutation.isPending}
        onCancel={() => setTerminalTarget(null)}
        onConfirm={handleTerminalConfirm}
      />
    </>
  );
}
