import { Link } from "@tanstack/react-router";
import { cn } from "@/shared/lib/cn";

const NAV_ITEMS: Array<{ to: string; label: string; exact?: boolean }> = [
  { to: "/admin", label: "Overview", exact: true },
  { to: "/admin/events", label: "Events" },
  { to: "/admin/item-definitions", label: "Item Definitions" },
  { to: "/admin/item-spawns", label: "Item Spawns" },
  { to: "/admin/bosses", label: "Bosses" },
  { to: "/admin/event-prizes", label: "Prizes" },
  { to: "/admin/prize-awards", label: "Prize Awards" },
  { to: "/admin/participants", label: "Participants" },
  { to: "/admin/sessions", label: "Sessions" },



  { to: "/admin/audit", label: "Audit" },
];

export function SideNav() {
  return (
    <nav className="flex w-56 shrink-0 flex-col gap-1 border-r-2 border-border bg-card p-3">
      <div className="mb-3 px-2 py-1 text-xs font-bold uppercase tracking-widest text-muted-foreground">
        Admin
      </div>
      {NAV_ITEMS.map((item) => (
        <Link
          key={item.to}
          to={item.to}
          activeOptions={{ exact: item.exact ?? false }}
          className={cn(
            "border-2 border-transparent px-3 py-2 text-sm text-foreground",
            "hover:border-border",
            "[&.active]:border-border [&.active]:bg-primary [&.active]:text-primary-foreground",
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
