import { SideNav } from "../components/SideNav";
import { EventPicker } from "../components/EventPicker";
import { UserMenu } from "../components/UserMenu";

export function ShellLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <SideNav />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-4 border-b-2 border-border bg-card px-6 py-3">
          <EventPicker />
          <UserMenu />
        </header>
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
