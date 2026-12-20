import { useQuery } from "@tanstack/react-query";
import { getParticipants, type AdminParticipantListQuery } from "./api";

export const participantsKeys = {
  all: ["admin", "participant"] as const,
  list: (query: AdminParticipantListQuery) =>
    [...participantsKeys.all, "list", query] as const,
};
export function useParticipantsList(
  query: AdminParticipantListQuery,
  enabled = true,
) {
  return useQuery({
    queryKey: participantsKeys.list(query),
    queryFn: () => getParticipants(query),
    enabled,
    refetchInterval: 15_000,
  });
}
