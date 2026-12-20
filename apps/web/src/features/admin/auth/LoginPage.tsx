import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { Button, Input } from "@/shared/ui";
import { ApiError } from "@/shared/api/ApiError";
import { useAuth } from "@/app/providers/auth-context";
import { useToast } from "@/app/providers/toast-context";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Password required"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { user, login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { redirect } = useSearch({ from: "/admin/login" });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({ resolver: zodResolver(loginSchema) });


  useEffect(() => {
    if (user) navigate({ to: redirect ?? "/admin", replace: true });
  }, [user, redirect, navigate]);

  async function onSubmit(values: LoginFormValues) {
    try {
      await login(values.email, values.password);
      navigate({ to: redirect ?? "/admin", replace: true });
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Login failed";
      toast({
        title: "Sign in failed",
        description: message,
        variant: "error",
      });
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-6 text-foreground">
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="w-full max-w-sm border-2 border-border bg-card p-6 shadow-pixel"
      >
        <h1 className="text-xl font-bold">Admin Sign In</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your event. Credentials are issued by the organizer.
        </p>

        <div className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium" htmlFor="email">
              Email
            </label>
            <Input
              id="email"
              type="email"
              autoComplete="username"
              autoFocus
              {...register("email")}
            />
            {errors.email && (
              <p className="mt-1 text-xs text-destructive">
                {errors.email.message}
              </p>
            )}
          </div>
          <div>
            <label
              className="mb-1 block text-xs font-medium"
              htmlFor="password"
            >
              Password
            </label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              {...register("password")}
            />
            {errors.password && (
              <p className="mt-1 text-xs text-destructive">
                {errors.password.message}
              </p>
            )}
          </div>
        </div>

        <Button type="submit" loading={isSubmitting} className="mt-6 w-full">
          Sign in
        </Button>
      </form>
    </div>
  );
}
