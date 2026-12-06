import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowRight } from "lucide-react";
import { AuthLayout } from "./AuthLayout.tsx";
import { Button, Field, Input } from "@components/common/ui";
import { PasswordInput } from "@components/common/PasswordInput";
import { useAppDispatch } from "@store/hooks";
import { runLogin, apiErrorMessage } from "@services/auth";
import { postAuthDestination } from "@app/auth/postAuthDestination";
import { canAccessSaasAdmin } from "@/navigation/saasAdminNavigation";
import { canAccessOrganizationAdmin } from "@/navigation/organizationAdminNavigation";
import { requiredPermissionsForPath } from "@/navigation/routeAccess";
import {
  ORGANIZATION_SETUP_WIZARD_PATH,
  shouldStartOrganizationSetup,
} from "@/navigation/organizationSetupState";
import { canAny } from "@services/authorization/permissions";
import { setMfaChallenge } from "./mfaChallenge.ts";

interface RedirectState {
  from?: { pathname?: string; search?: string };
  returnTo?: string;
}

const NON_RETURN_PATHS = new Set(["/", "/login", "/mfa", "/register"]);

/**
 * A stored return path is only honoured when the freshly signed-in session may
 * actually open it. Prevents an org admin from being bounced back into a stale
 * `/saas-admin` URL (and vice versa) after signing in.
 */
export function canOpenPath(
  pathname: string,
  permissions: readonly string[],
  activeOrganizationId?: string | null,
): boolean {
  if (!pathname.startsWith("/") || pathname.startsWith("//")) return false;
  const path = pathname.split(/[?#]/, 1)[0] ?? pathname;
  if (path.startsWith("/saas-admin"))
    return canAccessSaasAdmin(permissions);
  if (path.startsWith("/organization"))
    return canAccessOrganizationAdmin(permissions);
  if (path.startsWith("/instances/")) {
    const organizationId = /^\/instances\/([^/]+)(?:\/|$)/.exec(path)?.[1];
    if (!activeOrganizationId || organizationId !== activeOrganizationId) return false;
    const required = requiredPermissionsForPath(path);
    return required !== null && canAny([...permissions], required);
  }
  return true;
}

export function postLoginPath(
  state: unknown,
  permissions: readonly string[],
  instanceId?: string | null,
): string {
  if (shouldStartOrganizationSetup(permissions, instanceId)) {
    return ORGANIZATION_SETUP_WIZARD_PATH;
  }
  const redirect = state as RedirectState | null;
  const from = redirect?.from?.pathname;
  if (
    from &&
    !NON_RETURN_PATHS.has(from) &&
    canOpenPath(from, permissions, instanceId)
  ) {
    return `${from}${redirect?.from?.search ?? ""}`;
  }
  const returnTo = redirect?.returnTo;
  if (
    returnTo &&
    !NON_RETURN_PATHS.has(returnTo) &&
    canOpenPath(returnTo, permissions, instanceId)
  ) {
    return returnTo;
  }
  return postAuthDestination(permissions, instanceId);
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
      setError("Valid work email is required");
      setSubmitting(false);
      return;
    }
    if (!password.trim()) {
      setError("Password is required");
      setSubmitting(false);
      return;
    }
    try {
      const response = await runLogin(dispatch, {
        email: email.trim().toLowerCase(),
        password,
      });
      if (response.mfaRequired) {
        setMfaChallenge({ mfaToken: response.mfaToken });
        navigate("/mfa", { replace: true });
        return;
      }
      navigate(
        postLoginPath(
          location.state,
          response.permissions,
          response.activeOrganizationId,
        ),
        { replace: true },
      );
    } catch (err) {
      setError(apiErrorMessage((err as { data?: unknown })?.data));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Sign in"
      description="Use your work email address to reach your service desk workspace."
      footer={
        <p>
          No account yet?{" "}
          <Link
            to="/register"
            className="font-medium text-brand-600 hover:underline"
          >
            Create one
          </Link>
        </p>
      }
    >
<form onSubmit={handleSubmit} className="space-y-5">
        {error ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}
        {error?.toLowerCase().includes("verify your email") ? (
          <Link
            to="/verify-email"
            state={{ email }}
            className="block text-sm font-medium text-brand-600 hover:underline"
          >
            Resend verification email
          </Link>
        ) : null}

        <Field label="Work email" htmlFor="email">
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            autoFocus
            required
            placeholder="you@company.com"
          />
        </Field>

        <div>
          <div className="mb-1 flex items-baseline justify-between">
            <label
              htmlFor="password"
              className="text-xs font-medium text-slate-600"
            >
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-xs font-medium text-brand-600 hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <PasswordInput
            id="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            required
            placeholder="Enter your password"
          />
        </div>

        <Button type="submit" className="w-full" loading={submitting}>
          {submitting ? "Signing in" : "Sign in"}
          {submitting ? null : <ArrowRight className="ml-2 h-4 w-4" />}
        </Button>
      </form>
    </AuthLayout>
  );
}
