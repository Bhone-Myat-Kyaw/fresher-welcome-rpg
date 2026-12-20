import { Outlet } from "@tanstack/react-router";
import { RequireAuth } from "./RequireAuth";
import { ShellLayout } from "./ShellLayout";

export function AdminShell() {
  return (
    <RequireAuth>
      <ShellLayout>
        <Outlet />
      </ShellLayout>
    </RequireAuth>
  );
}
