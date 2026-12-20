import { QueryProvider } from "@/app/providers/QueryProvider";
import { AuthProvider } from "@/app/providers/AuthProvider";
import { ToastProvider } from "@/app/providers/ToastProvider";
import { RouterProvider } from "@tanstack/react-router";
import { adminRouter } from "./router";

export function AdminApp() {
  return (
    <QueryProvider>
      <AuthProvider>
        <ToastProvider>
          <RouterProvider router={adminRouter} />
        </ToastProvider>
      </AuthProvider>
    </QueryProvider>
  );
}
