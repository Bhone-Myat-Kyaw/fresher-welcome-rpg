import {
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
} from "@tanstack/react-router";
import { AdminShell } from "./layouts/AdminShell";
import { LoginPage } from "./auth/LoginPage";
import { OverviewPage } from "./overview/OverviewPage";

import { EventsPage } from "./events/EventsPage";
import { EventDetailPage } from "./events/EventDetailPage";
import { ItemDefinitionsPage } from "./item-definitions/ItemDefinitionsPage";
import { ItemSpawnsPage } from "./item-spawns/ItemSpawnsPage";
import { ItemSpawnFormPage } from "./item-spawns/ItemSpawnFormPage";
import { BossesPage } from "./bosses/BossesPage";
import { EventPrizesPage } from "./event-prizes/EventPrizesPage";
import { ParticipantsPage } from "./participants/ParticipantsPage";
import { SessionsPage } from "./sessions/SessionsPage";
import { AuditPage } from "./audit/AuditPage";
import {
  AUDIT_TABS,
  BOSS_STATUSES,
  SCORE_SOURCE_TYPES,
  type AuditSearchParams,
  type AuditTab,
} from "@/features/admin/audit/search";
import type { BossEncounterStatus, ScoreSourceType } from "@/shared/types/domain";
import { PrizeAwardsPage } from "./prize-awards/PrizeAwardsPage";

const rootRoute = createRootRoute({
  component: () => <Outlet />,
});

const adminRootRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/admin",
  component: () => <Outlet />,
});

const loginRoute = createRoute({
  getParentRoute: () => adminRootRoute,
  path: "/login",
  validateSearch: (search: Record<string, unknown>) => ({
    redirect: typeof search.redirect === "string" ? search.redirect : undefined,
  }),
  component: LoginPage,
});


const authedLayoutRoute = createRoute({
  getParentRoute: () => adminRootRoute,
  id: "authed",
  component: AdminShell,
});

const indexRoute = createRoute({
  getParentRoute: () => authedLayoutRoute,
  path: "/",
  component: OverviewPage,
});

const eventsRoute = createRoute({
  getParentRoute: () => authedLayoutRoute,
  path: "/events",
  component: () => <EventsPage />,
});

const eventsDetailRoute = createRoute({
  getParentRoute: () => authedLayoutRoute,
  path: "/events/$eventId",
  component: () => <EventDetailPage />,
});

const itemDefinitionsRoute = createRoute({
  getParentRoute: () => authedLayoutRoute,
  path: "/item-definitions",
  component: () => <ItemDefinitionsPage />,
});

const itemSpawnsRoute = createRoute({
  getParentRoute: () => authedLayoutRoute,
  path: "/item-spawns",
  component: () => <ItemSpawnsPage />,
});

const bossesRoute = createRoute({
  getParentRoute: () => authedLayoutRoute,
  path: "/bosses",
  component: BossesPage,
});

const prizesRoute = createRoute({
  getParentRoute: () => authedLayoutRoute,
  path: "/event-prizes",
  component: EventPrizesPage,
});

const prizeAwardsRoute = createRoute({
  getParentRoute: () => authedLayoutRoute,
  path: "/prize-awards",
  component: PrizeAwardsPage,
});

const participantsRoute = createRoute({
  getParentRoute: () => authedLayoutRoute,
  path: "/participants",
  component: ParticipantsPage,
});

const sessionsRoute = createRoute({
  getParentRoute: () => authedLayoutRoute,
  path: "/sessions",
  component: SessionsPage,
});




















const itemSpawnNewRoute = createRoute({
  getParentRoute: () => authedLayoutRoute,
  path: "/item-spawns/new",
  component: ItemSpawnFormPage,
});

const itemSpawnEditRoute = createRoute({
  getParentRoute: () => authedLayoutRoute,
  path: "/item-spawns/$spawnId/edit",
  component: ItemSpawnFormPage,
});

const auditRoute = createRoute({
  getParentRoute: () => authedLayoutRoute,
  path: "/audit",
  validateSearch: (search: Record<string, unknown>): AuditSearchParams => {
    const tab = search.tab;
    const validTab: AuditTab =
      typeof tab === "string" && (AUDIT_TABS as readonly string[]).includes(tab)
        ? (tab as AuditTab)
        : "score-transactions";

    const page =
      typeof search.page === "number" && search.page > 0 ? search.page : 1;

    const participantId =
      typeof search.participantId === "string" && search.participantId
        ? search.participantId
        : undefined;

    const sourceType =
      typeof search.sourceType === "string" &&
      (SCORE_SOURCE_TYPES as readonly string[]).includes(search.sourceType)
        ? (search.sourceType as ScoreSourceType)
        : undefined;

    const idempotencyKey =
      typeof search.idempotencyKey === "string" && search.idempotencyKey
        ? search.idempotencyKey
        : undefined;

    const bossStatus =
      typeof search.bossStatus === "string" &&
      (BOSS_STATUSES as readonly string[]).includes(search.bossStatus)
        ? (search.bossStatus as BossEncounterStatus)
        : undefined;

    return {
      tab: validTab,
      page,
      participantId,
      sourceType,
      idempotencyKey,
      bossStatus,
    };
  },
  component: AuditPage,
});

const routeTree = rootRoute.addChildren([
  adminRootRoute.addChildren([
    loginRoute,
    authedLayoutRoute.addChildren([
      indexRoute,
      eventsRoute,
      eventsDetailRoute,
      itemDefinitionsRoute,
      itemSpawnsRoute,
      bossesRoute,
      prizesRoute,
      participantsRoute,
      sessionsRoute,
      auditRoute,
      prizeAwardsRoute,



      itemSpawnNewRoute,
      itemSpawnEditRoute,
    ]),
  ]),
]);

export const adminRouter = createRouter({
  routeTree,
  defaultPreload: "intent",
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof adminRouter;
  }
}
