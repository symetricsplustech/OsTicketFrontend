import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CheckCircle2, ChevronRight, Circle, ExternalLink } from "lucide-react";
import { BaseScreen } from "@layouts";
import { Button, ErrorState, PageLoader } from "@components/common/ui";
import { useAppSelector } from "@store/hooks";
import { selectAuth } from "@services/auth/authSlice";
import { apiErrorMessage } from "@services/http";
import {
  useGetSettingQuery,
  usePutSettingMutation,
} from "@services/organizationadmin/settingsApi";
import { firstAccessibleOrganizationAdminPath } from "@/navigation/organizationAdminNavigation";
import {
  cacheOrganizationSetupComplete,
} from "@/navigation/organizationSetupState";

const SETUP_SETTING_KEY = "onboarding.setup-wizard";

const SETUP_STEPS = [
  {
    id: "organization-profile",
    title: "Complete your organization profile",
    description: "Confirm the organization name, contact details, locale, and branding.",
    href: "/organization/organization-settings/organization-profile",
  },
  {
    id: "users",
    title: "Review your users and invite your team",
    description: "Add the people who will work in the service desk and confirm their access.",
    href: "/organization/organization-users/user-management/all-users",
  },
  {
    id: "departments",
    title: "Set up departments",
    description: "Create the organizational structure used to route and report on work.",
    href: "/organization/organization-users/organization-structure/departments",
  },
  {
    id: "roles",
    title: "Review roles and access",
    description: "Check role permissions and assign the appropriate access to your team.",
    href: "/organization/roles-access-control/roles/all-roles",
  },
  {
    id: "service-hours",
    title: "Configure service desk hours",
    description: "Set operating hours and support coverage for your organization.",
    href: "/organization/service-desk/service-desk-operating-hours",
  },
  {
    id: "catalog",
    title: "Review the service catalog",
    description: "Confirm which services employees can request from the catalog.",
    href: "/organization/service-catalog/catalog-items",
  },
  {
    id: "notifications",
    title: "Configure notifications",
    description: "Review the messages and alerts sent to employees and service teams.",
    href: "/organization/notifications-communications/notification-rules",
  },
] as const;

interface SetupProgress {
  completed: boolean;
  skipped: boolean;
  completedStepIds: string[];
}

const EMPTY_PROGRESS: SetupProgress = {
  completed: false,
  skipped: false,
  completedStepIds: [],
};

function readProgress(value: unknown): SetupProgress {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return EMPTY_PROGRESS;
  }
  const record = value as Record<string, unknown>;
  return {
    completed: record.completed === true,
    skipped: record.skipped === true,
    completedStepIds: Array.isArray(record.completedStepIds)
      ? record.completedStepIds.filter(
          (stepId): stepId is string => typeof stepId === "string",
        )
      : [],
  };
}

function isMissingSetting(error: unknown): boolean {
  return (
    error !== null &&
    typeof error === "object" &&
    "status" in error &&
    error.status === 404
  );
}

export function OrganizationSetupWizardPage() {
  const navigate = useNavigate();
  const { selectedInstance, permissions } = useAppSelector(selectAuth);
  const organizationId = selectedInstance?._id ?? "";
  const {
    data,
    error,
    isError,
    isLoading,
    refetch,
  } = useGetSettingQuery(SETUP_SETTING_KEY, { skip: !organizationId });
  const [putSetting, { isLoading: isSaving }] = usePutSettingMutation();
  const [savingAction, setSavingAction] = useState<
    "skip" | "save" | "complete" | null
  >(null);
  const [completedStepIds, setCompletedStepIds] = useState<string[]>([]);
  const [saveMessage, setSaveMessage] = useState("");
  const [saveError, setSaveError] = useState("");

  const settingValue = data?.data?.value;
  const savedProgress = readProgress(settingValue);
  const missingSetting = isError && isMissingSetting(error);

  useEffect(() => {
    if (settingValue !== undefined) {
      setCompletedStepIds(savedProgress.completedStepIds);
    }
  }, [settingValue]);

  useEffect(() => {
    if (
      !organizationId ||
      isLoading ||
      (isError && !missingSetting) ||
      !savedProgress.completed
    ) {
      return;
    }
    cacheOrganizationSetupComplete(organizationId);
    navigate(
      firstAccessibleOrganizationAdminPath(permissions) ?? "/organization",
      { replace: true },
    );
  }, [
    isError,
    isLoading,
    missingSetting,
    navigate,
    organizationId,
    permissions,
    savedProgress.completed,
  ]);

  const persistProgress = async (
    completed: boolean,
    skipped: boolean,
    action: "skip" | "save" | "complete",
  ): Promise<boolean> => {
    if (!organizationId) {
      setSaveError("Your active organization could not be determined. Sign in again and retry.");
      return false;
    }

    setSaveError("");
    setSaveMessage("");
    setSavingAction(action);
    try {
      await putSetting({
        key: SETUP_SETTING_KEY,
        value: { completed, skipped, completedStepIds },
      }).unwrap();
      setSaveMessage(
        completed
          ? "Setup is complete. Opening your organization dashboard."
          : "Your setup progress has been saved.",
      );
      if (completed) {
        cacheOrganizationSetupComplete(organizationId);
        navigate(
          firstAccessibleOrganizationAdminPath(permissions) ?? "/organization",
          { replace: true },
        );
      }
      return true;
    } catch (saveFailure) {
      setSaveError(apiErrorMessage(saveFailure));
      return false;
    } finally {
      setSavingAction(null);
    }
  };

  const toggleStep = (stepId: string) => {
    setSaveMessage("");
    setCompletedStepIds((current) =>
      current.includes(stepId)
        ? current.filter((value) => value !== stepId)
        : [...current, stepId],
    );
  };

  const allStepsComplete = SETUP_STEPS.every((step) =>
    completedStepIds.includes(step.id),
  );
  const progressPercent = Math.round(
    (SETUP_STEPS.filter((step) => completedStepIds.includes(step.id)).length /
      SETUP_STEPS.length) *
      100,
  );

  if (!organizationId) {
    return (
      <BaseScreen title="Organization setup">
        <ErrorState message="No active organization was found for this session. Sign in again to continue setup." />
      </BaseScreen>
    );
  }

  if (isLoading) return <PageLoader label="Loading organization setup…" />;

  if (isError && !missingSetting) {
    return (
      <BaseScreen title="Organization setup">
        <div className="space-y-3">
          <ErrorState message={`Could not load setup progress: ${apiErrorMessage(error)}`} />
          <Button variant="outline" onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      </BaseScreen>
    );
  }

  return (
    <BaseScreen
      title="Organization setup"
      description="A few essentials will help your team start using the service desk."
      breadcrumbs={[{ label: "Dashboard" }, { label: "Setup Wizard" }]}
      backTo="/organization"
      backLabel="Back to organization"
    >
      <div className="mx-auto max-w-4xl space-y-6">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:p-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-brand-700">
                Welcome to your organization
              </p>
              <h2 className="mt-1 text-xl font-bold text-slate-900">
                Let’s get your workspace ready
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                Follow these steps to prepare your organization. You can open each
                configuration area, make changes, and return here to track progress.
              </p>
            </div>
            <p className="shrink-0 rounded-full bg-brand-50 px-3 py-1.5 text-sm font-semibold text-brand-700">
              {progressPercent}% complete
            </p>
          </div>
          <div
            className="mt-5 h-2 overflow-hidden rounded-full bg-slate-100"
            role="progressbar"
            aria-label="Organization setup progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progressPercent}
          >
            <div
              className="h-full rounded-full bg-brand-600 transition-[width]"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </section>

        <ol className="space-y-3">
          {SETUP_STEPS.map((step, index) => {
            const isComplete = completedStepIds.includes(step.id);
            return (
              <li key={step.id}>
                <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <span className="mt-0.5 shrink-0" aria-hidden="true">
                        {isComplete ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                        ) : (
                          <Circle className="h-5 w-5 text-slate-300" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Step {index + 1}
                        </p>
                        <h3 className="mt-1 font-semibold text-slate-900">
                          {step.title}
                        </h3>
                        <p className="mt-1 text-sm leading-5 text-slate-600">
                          {step.description}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                      <Link
                        to={step.href}
                        className="inline-flex min-h-11 items-center gap-1 rounded-md px-3 text-sm font-medium text-brand-700 hover:bg-brand-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                        onClick={(event) => {
                          event.preventDefault();
                          void persistProgress(false, false, "save").then(
                            (saved) => {
                              if (saved) navigate(step.href);
                            },
                          );
                        }}
                      >
                        Open setup
                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      </Link>
                      <Button
                        type="button"
                        size="sm"
                        variant={isComplete ? "secondary" : "outline"}
                        className="min-h-11"
                        disabled={isSaving || savingAction !== null}
                        aria-pressed={isComplete}
                        onClick={() => toggleStep(step.id)}
                      >
                        {isComplete ? "Completed" : "Mark complete"}
                      </Button>
                    </div>
                  </div>
                </article>
              </li>
            );
          })}
        </ol>

        {(saveError || saveMessage) && (
          <div
            className={`rounded-lg border px-4 py-3 text-sm ${
              saveError
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-emerald-200 bg-emerald-50 text-emerald-800"
            }`}
            role={saveError ? "alert" : "status"}
          >
            {saveError || saveMessage}
          </div>
        )}

        <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <Button
            type="button"
            variant="ghost"
            loading={savingAction === "skip"}
            disabled={isSaving || savingAction !== null}
            onClick={() => {
              void persistProgress(false, true, "skip").then((saved) => {
                if (saved) {
                  navigate(
                    firstAccessibleOrganizationAdminPath(permissions) ??
                      "/organization",
                    { replace: true },
                  );
                }
              });
            }}
          >
            Skip for now
          </Button>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              loading={savingAction === "save"}
              disabled={isSaving || savingAction !== null}
              onClick={() => void persistProgress(false, false, "save")}
            >
              Save progress
            </Button>
            <Button
              type="button"
              loading={savingAction === "complete"}
              disabled={!allStepsComplete || isSaving || savingAction !== null}
              onClick={() => void persistProgress(true, false, "complete")}
            >
              Complete setup
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
        <p className="text-center text-xs text-slate-500">
          Your progress is saved to this organization and can be continued later.
        </p>
      </div>
    </BaseScreen>
  );
}
