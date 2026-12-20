import { StrictMode, Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import "@/styles/index.css";
import "@/styles/boss-fight.css";

const PlayerApp = lazy(() =>
  import("@/features/player/PlayerApp").then((m) => ({ default: m.PlayerApp })),
);
const AdminApp = lazy(() =>
  import("@/features/admin/AdminApp").then((m) => ({ default: m.AdminApp })),
);

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("Root element #root was not found");

const isAdminRoute = window.location.pathname.startsWith("/admin");

createRoot(rootElement).render(
  <StrictMode>
    <Suspense
      fallback={
        <div
          className={
            isAdminRoute
              ? "min-h-screen flex items-center justify-center text-sm"
              : "min-h-screen bg-[#1a1a2e] text-amber-200 font-mono flex items-center justify-center"
          }
        >
          Loading...
        </div>
      }
    >
      {isAdminRoute ? <AdminApp /> : <PlayerApp />}
    </Suspense>
  </StrictMode>,
);
