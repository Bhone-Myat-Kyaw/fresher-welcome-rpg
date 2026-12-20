import { useNavigate } from "@tanstack/react-router";
import { Button, Dialog } from "@/shared/ui";
import { useAuth } from "@/app/providers/auth-context";
import { useState } from "react";

export function UserMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  if (!user) return null;

  async function handleLogout() {
    setIsSigningOut(true);
    try {
      await logout();
      navigate({
        to: "/admin/login",
        search: { redirect: undefined },
        replace: true,
      });
    } finally {
      setIsSigningOut(false);
      setConfirmOpen(false);
    }
  }

  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="text-muted-foreground">{user.email}</span>
      <Button variant="ghost" size="sm" onClick={() => setConfirmOpen(true)}>
        Sign out
      </Button>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>Sign out?</Dialog.Title>
            <Dialog.Description>
              You&apos;ll need to sign in again to manage this event.
            </Dialog.Description>
          </Dialog.Header>
          <Dialog.Footer>
            <Dialog.Close>Cancel</Dialog.Close>
            <Button
              variant="danger"
              loading={isSigningOut}
              onClick={handleLogout}
            >
              Sign out
            </Button>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog>
    </div>
  );
}
