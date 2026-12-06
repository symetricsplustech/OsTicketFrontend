import { useState, useCallback } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { ChevronRight, Lock, RefreshCw } from "lucide-react";
import { AuthLayout } from "./AuthLayout";
import { Button } from "@components/common/ui";
import { useAppDispatch, useAppSelector } from "@store/hooks";
import {
  instanceSelected,
  selectAuth,
} from "@services/auth/authSlice";
import {
  apiErrorMessage,
  useSwitchOrganizationMutation,
  useOrganizationMembershipsQuery,
} from "@services/auth";
import { postAuthDestination } from "@app/auth/postAuthDestination";

export function InstanceSelectorScreen() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const auth = useAppSelector(selectAuth);
  const [switchOrganization, { isLoading: isSwitching }] =
    useSwitchOrganizationMutation();
  const [error, setError] = useState<string | null>(null);

  const {
    data,
    isLoading,
    isError,
    error: queryError,
    refetch,
  } = useOrganizationMembershipsQuery(undefined, { skip: !auth.token });
  const memberships = data?.data ?? [];

  const handleSelect = useCallback(
    async (organizationId: string, organizationName: string, organizationStatus: string) => {
      if (!auth.token) {
        navigate("/login", { replace: true });
        return;
      }
      setError(null);
      try {
        const response = await switchOrganization({ organizationId }).unwrap();
        const switched = response.data;
        dispatch(
          instanceSelected({
            token: switched.accessToken,
            instance: {
              _id: switched.activeOrganizationId,
              name: organizationName,
              status: organizationStatus,
            },
            role: switched.roles[0] ?? null,
            roles: switched.roles,
            permissions: switched.permissions,
          }),
        );
        navigate(
          postAuthDestination(switched.permissions, switched.activeOrganizationId),
          { replace: true },
        );
      } catch (cause) {
        setError(apiErrorMessage(cause));
      }
    },
    [auth.token, dispatch, navigate, switchOrganization],
  );

  if (!auth.token) return <Navigate to="/login" replace />;

  if (isLoading) {
    return (
      <AuthLayout
        title="Select Your Organization"
        description="Choose the organization workspace you want to enter."
      >
        <div className="text-center py-12" role="status" aria-busy="true">
          <RefreshCw className="mx-auto h-8 w-8 text-[hsl(var(--muted-foreground))] mb-3" />
          <p className="text-sm text-[hsl(var(--muted-foreground))]">
            Loading your organizations…
          </p>
        </div>
      </AuthLayout>
    );
  }

  if (isError) {
    return (
      <AuthLayout
        title="Select Your Organization"
        description="Choose the organization workspace you want to enter."
      >
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <p>{apiErrorMessage(queryError)}</p>
          <Button
            type="button"
            className="mt-3"
            onClick={() => void refetch()}
          >
            Try again
          </Button>
        </div>
      </AuthLayout>
    );
  }

  if (memberships.length === 0) {
    return (
      <AuthLayout
        title="Select Your Organization"
        description="Choose the organization workspace you want to enter."
      >
        <div className="text-center py-12">
          <RefreshCw className="mx-auto h-8 w-8 text-[hsl(var(--muted-foreground))] mb-3" />
          <p className="text-sm text-[hsl(var(--muted-foreground))]">
            No organizations are available for this account. Contact your
            administrator if you believe this is a mistake.
          </p>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Select Your Organization"
      description="Choose the organization workspace you want to enter."
    >
      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 mb-4"
        >
          <Lock className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      <div className="space-y-3">
        {memberships.map((membership) => {
          const isActive = membership.organizationStatus === "ACTIVE";
          if (!isActive) {
            return (
              <section
                key={membership.membershipId}
                className="space-y-3 rounded-lg border border-amber-200 bg-amber-50 p-4"
                aria-label={`${membership.organizationName} workspace status`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="min-w-0 truncate font-medium text-slate-900">
                    {membership.organizationName}
                  </h2>
                  <span className="rounded bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-800">
                    {membership.organizationStatus}
                  </span>
                </div>
                {membership.organizationStatus === "PROVISIONING" ? (
                  <div className="space-y-3">
                    <p className="text-sm leading-5 text-amber-900">
                      This workspace is waiting for its administrator to verify
                      their email. Verify it to activate the organization and
                      continue.
                    </p>
                    <Link
                      to="/verify-email"
                      state={{ email: auth.user?.email ?? "" }}
                      className="inline-flex min-h-11 items-center rounded-md bg-amber-900 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-900"
                    >
                      Verify email or resend the link
                    </Link>
                  </div>
                ) : (
                  <p className="text-sm leading-5 text-amber-900">
                    This workspace is not available right now. Contact your
                    organization administrator for help.
                  </p>
                )}
              </section>
            );
          }

          return (
            <Button
              key={membership.membershipId}
              type="button"
              onClick={() =>
                handleSelect(
                  membership.organizationId,
                  membership.organizationName,
                  membership.organizationStatus,
                )
              }
              disabled={isSwitching}
              loading={isSwitching}
              className="w-full justify-start text-left bg-[hsl(var(--background))] border border-[hsl(var(--border))] hover:bg-[hsl(var(--accent))]"
            >
              <div className="flex items-center justify-between w-full">
                <div className="flex items-center gap-3">
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-[hsl(var(--primary))]"
                  />
                  <span className="truncate font-medium text-[hsl(var(--foreground))]">
                    {membership.organizationName}
                  </span>
                  <span
                    className="text-xs font-medium px-2 py-0.5 rounded bg-emerald-100 text-emerald-700"
                  >
                    {membership.organizationStatus}
                  </span>
                </div>
              </div>
            </Button>
          );
        })}
      </div>
    </AuthLayout>
  );
}
