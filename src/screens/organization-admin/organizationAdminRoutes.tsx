import { Navigate, useParams, type RouteObject } from "react-router-dom";
import {
  ORGANIZATION_ADMIN_BASE_PATH,
  ORGANIZATION_ADMIN_HOME_PATH,
  ORGANIZATION_ADMIN_NAVIGATION,
} from "@/navigation/organizationAdminNavigation.tsx";
import { OrganizationAdminSurface } from "./OrganizationAdminSurface";
import { OrganizationResourceDetailScreen } from "./OrganizationResourceDetailScreen";
import { OrganizationCustomersDirectoryPage } from "./customers/OrganizationCustomersDirectoryPage";
import { OrganizationCustomerCreatePage } from "./customers/OrganizationCustomerCreatePage";
import { OrganizationCustomerDetailPage } from "./customers/OrganizationCustomerDetailPage";
import {
  OrganizationCustomerContactsPage,
  OrganizationCustomerPortalAccessPage,
} from "./customers/OrganizationCustomerContactsPage";
import { OrganizationCustomerSitesPage } from "./customers/OrganizationCustomerSitesPage";
import { OrganizationCustomerTicketsPage } from "./customers/OrganizationCustomerTicketsPage";
import { AccessReviewDetailPage } from "./pages/organization/AccessReviewDetailPage";
import { ResourceListScreen } from "@components/common/resource/ResourceListScreen";
import { ConfigPanelScreen } from "@components/common/resource/ConfigPanelScreen";
import { ORGANIZATION_RESOURCE_LISTS, ORGANIZATION_RESOURCE_PANELS } from "./resources";
import { ORGANIZATION_SCREEN_ROUTES } from "./pages/organization";
import { KnowledgeDetailScreen as KnowledgeArticleDetailScreen } from "./resources/knowledge/KnowledgeDetailScreen";
import { CiDetailScreen as ConfigurationItemDetailScreen } from "./resources/cmdb/CiDetailScreen";
import IncidentListScreen from "./pages/organization/IncidentListScreen";
import { IncidentDetailPage } from "./pages/organization/IncidentDetailPage";
import ProblemDetailScreen from "./pages/organization/ProblemDetailScreen";
import ChangeDetailScreen from "./pages/organization/ChangeDetailScreen";
import ServiceRequestDetailScreen from "./pages/organization/ServiceRequestDetailScreen";
import AssetDetailScreen from "./pages/organization/AssetDetailScreen";
import MajorIncidentDetailScreen from "./pages/organization/MajorIncidentDetailScreen";
import WorkflowDetailScreen from "./pages/organization/WorkflowDetailScreen";
import UsersDetailScreen from "./pages/organization/UsersDetailScreen";
import RolesDetailScreen from "./pages/organization/RolesDetailScreen";
import DepartmentDetailScreen from "./pages/organization/DepartmentDetailScreen";
import SlaDetailScreen from "./pages/organization/SlaDetailScreen";
import CatalogDetailScreen from "./pages/organization/CatalogDetailScreen";
import WorkOrderListScreen from "./pages/field-service/WorkOrderListScreen";
import WorkOrderDetailScreen from "./pages/field-service/WorkOrderDetailScreen";
import EmployeeCenterScreen from "./pages/employee-center/EmployeeCenterScreen";
import UniversalRequestListScreen from "./pages/universal-requests/UniversalRequestListScreen";
import OperationsNOCScreen from "./pages/operations-noc/OperationsNOCScreen";
import InteractionListScreen from "./pages/interactions/InteractionListScreen";
import ApprovalListScreen from "./pages/approvals/ApprovalListScreen";
import ReportListScreen from "./pages/reports-analytics/ReportListScreen";
import OperationalDashboardScreen from "./pages/dashboard/OperationalDashboardScreen";
import { SlaMonitorScreen } from "./pages/organization/SlaMonitorScreen";
import InteractionDetailScreen from "./pages/interactions/InteractionDetailScreen";
import ApprovalDetailScreen from "./pages/approvals/ApprovalDetailScreen";
import ReportBuilderScreen from "./pages/reports-analytics/ReportBuilderScreen";
import ScheduledReportsScreen from "./pages/reports-analytics/ScheduledReportsScreen";
import ExportHistoryScreen from "./pages/reports-analytics/ExportHistoryScreen";
import SavedFiltersScreen from "./pages/reports-analytics/SavedFiltersScreen";
import SavedViewsScreen from "./pages/reports-analytics/SavedViewsScreen";
import OrganizationSettingsScreen from "./pages/organization/OrganizationSettingsScreen";
import { OrganizationSetupWizardPage } from "./pages/dashboard/OrganizationSetupWizardPage";

function LegacyResourceDetailRedirect({ targetPath }: { targetPath: string }) {
  const { id } = useParams();
  return (
    <Navigate
      to={id ? `${targetPath}/${encodeURIComponent(id)}` : targetPath}
      replace
    />
  );
}

function KnowledgeArticleDetailRoute() {
  const { id } = useParams();
  return id ? (
    <KnowledgeArticleDetailScreen params={{ id }} />
  ) : (
    <Navigate to="/organization/knowledge-management/knowledge-articles" replace />
  );
}

function ConfigurationItemDetailRoute() {
  const { id } = useParams();
  return id ? (
    <ConfigurationItemDetailScreen params={{ id }} />
  ) : (
    <Navigate to="/organization/cmdb-assets/cmdb/configuration-items" replace />
  );
}

/**
 * Nav leaves whose closest real screen is another wired destination (the
 * target is the same resource, or a superset view of it). They redirect
 * instead of rendering an unwired page.
 */
export const LEAF_ALIASES: ReadonlyArray<readonly [string, string]> = [
  // Organization & Users
  ["organization-users/organization-profile/organization-details", "organization-settings/organization-profile"],
  ["organization-users/organization-profile/logo-and-branding", "organization-settings/branding-and-logo"],
  ["organization-users/organization-profile/contact-information", "organization-settings/organization-contact-details"],
  ["organization-users/organization-profile/address-and-regional-information", "organization-settings/organization-profile"],
  ["organization-users/organization-profile/timezone-and-locale", "organization-settings/timezone-and-date-format"],
  ["organization-users/organization-structure/business-units", "organization-users/organization-structure/departments"],
  ["organization-users/organization-structure/offices-and-sites", "organization-users/organization-structure/locations"],
  ["organization-users/user-management/user-profile", "organization-users/user-management/all-users"],
  ["organization-users/user-management/edit-user", "organization-users/user-management/all-users"],
  ["organization-users/user-management/activate-suspend-user", "organization-users/user-management/all-users"],
  ["organization-users/user-management/deactivate-user", "organization-users/user-management/all-users"],
  ["organization-users/user-management/last-login-and-account-status", "organization-users/user-management/user-login-and-activity-history"],
  ["organization-users/user-lifecycle/access-review", "roles-access-control/access-governance/access-review-campaigns"],
  // Roles & Access Control
  ["roles-access-control/roles/edit-role", "roles-access-control/roles/all-roles"],
  ["roles-access-control/roles/clone-role", "roles-access-control/roles/all-roles"],
  ["roles-access-control/roles/assign-role", "roles-access-control/roles/all-roles"],
  ["roles-access-control/roles/role-members", "roles-access-control/roles/all-roles"],
  ["roles-access-control/access-policies/department-based-access", "roles-access-control/access-policies/user-access-policies"],
  ["roles-access-control/access-policies/group-based-access", "roles-access-control/access-policies/user-access-policies"],
  ["roles-access-control/access-policies/record-level-access-rules", "roles-access-control/access-policies/user-access-policies"],
  ["roles-access-control/access-policies/field-level-restrictions", "roles-access-control/access-policies/user-access-policies"],
  ["roles-access-control/user-assignments/user-to-role-assignments", "roles-access-control/roles/all-roles"],
  ["roles-access-control/access-governance/privileged-access-review", "roles-access-control/access-governance/access-review-campaigns"],
  ["roles-access-control/access-governance/permission-change-history", "security-audit/organization-audit-logs"],
  // Service Desk
  ["service-desk/service-desk-overview", "dashboard/operational-summary"],
  ["service-desk/queue-workload", "dashboard/team-workload"],
  ["service-desk/service-desk-activity-history", "dashboard/recent-organization-activity"],
  ["dashboard/open-service-requests", "request-management/all-service-requests"],
  ["dashboard/change-calendar", "change-management/change-calendar"],
  ["dashboard/pending-approvals", "approvals/all-approvals"],
  ["dashboard/notifications-and-alerts", "notifications-communications/notification-delivery-logs"],
  // Incident Management
  ["incident-management/incident-overview", "dashboard/open-incidents-summary"],
  ["incident-management/major-incident-communication", "incident-management/major-incident-management"],
  ["incident-management/escalation-configuration", "sla-service-performance/escalation-rules"],
  ["incident-management/incident-notifications", "notifications-communications/notification-rules"],
  // Problem Management
  ["problem-management/problem-overview", "problem-management/all-problems"],
  ["problem-management/workaround-library", "problem-management/known-errors"],
  // Change Management
  ["change-management/change-overview", "change-management/all-change-requests"],
  ["change-management/standard-changes", "change-management/all-change-requests"],
  ["change-management/normal-changes", "change-management/all-change-requests"],
  ["change-management/emergency-changes", "change-management/all-change-requests"],
  ["change-management/change-approval-policies", "workflow-automation/approval-workflows"],
  ["change-management/maintenance-windows", "change-management/change-calendar"],
  // Request Management
  ["request-management/request-overview", "request-management/all-service-requests"],
  ["request-management/request-approval-policies", "workflow-automation/approval-workflows"],
  ["request-management/request-notifications", "notifications-communications/notification-rules"],
  // Service Catalog
  ["service-catalog/catalog-overview", "service-catalog/catalog-items"],
  ["service-catalog/edit-catalog-item", "service-catalog/catalog-items"],
  ["service-catalog/catalog-item-approvals", "workflow-automation/approval-workflows"],
  ["service-catalog/fulfillment-workflows", "workflow-automation/workflow-definitions"],
  ["service-catalog/assignment-and-routing-rules", "service-desk/ticket-routing-rules"],
  // Knowledge Management
  ["knowledge-management/knowledge-overview", "knowledge-management/knowledge-articles"],
  ["knowledge-management/knowledge-bases", "knowledge-management/knowledge-articles"],
  ["service-catalog/knowledge-articles", "knowledge-management/knowledge-articles"],
  // SLA & Service Performance
  ["sla-service-performance/sla-dashboard", "sla-service-performance/sla-policies"],
  ["sla-service-performance/response-time-targets", "sla-service-performance/sla-policies"],
  ["sla-service-performance/resolution-time-targets", "sla-service-performance/sla-policies"],
  ["sla-service-performance/business-hours", "service-desk/service-desk-operating-hours"],
  ["sla-service-performance/holiday-calendars", "organization-settings/holiday-calendars"],
  ["sla-service-performance/sla-pause-conditions", "sla-service-performance/sla-policies"],
  ["sla-service-performance/sla-start-and-stop-conditions", "sla-service-performance/sla-policies"],
  ["sla-service-performance/warning-thresholds", "sla-service-performance/sla-policies"],
  ["sla-service-performance/sla-assignment-rules", "sla-service-performance/sla-policies"],
  ["sla-service-performance/breach-history", "reports-analytics/sla-breach-history"],
  // Workflow & Automation
  ["workflow-automation/workflow-dashboard", "workflow-automation/workflow-execution-history"],
  ["workflow-automation/workflow-designer", "workflow-automation/workflow-definitions"],
  ["workflow-automation/workflow-version-history", "workflow-automation/workflow-definitions"],
  ["workflow-automation/workflow-validation", "workflow-automation/workflow-definitions"],
  ["workflow-automation/publish-and-retire-workflows", "workflow-automation/workflow-definitions"],
  ["workflow-automation/failed-workflow-runs", "workflow-automation/workflow-execution-history"],
  ["workflow-automation/retry-and-cancel-eligible-runs", "workflow-automation/workflow-execution-history"],
  ["workflow-automation/business-rules", "workflow-automation/automation-rules"],
  ["workflow-automation/trigger-configuration", "workflow-automation/automation-rules"],
  ["workflow-automation/scheduled-automation", "workflow-automation/automation-rules"],
  ["workflow-automation/conditional-actions", "workflow-automation/automation-rules"],
  ["workflow-automation/assignment-automation", "workflow-automation/automation-rules"],
  ["workflow-automation/notification-automation", "workflow-automation/automation-rules"],
  // CMDB & Assets
  ["cmdb-assets/cmdb/cmdb-overview", "cmdb-assets/cmdb/configuration-items"],
  ["cmdb-assets/cmdb/dependency-maps", "cmdb-assets/cmdb/ci-relationships"],
  ["cmdb-assets/cmdb/all-cis", "cmdb-assets/cmdb/configuration-items"],
  ["cmdb-assets/cmdb/cmdb-import-jobs", "organization-users/user-management/user-import-history"],
  ["cmdb-assets/asset-management/asset-overview", "cmdb-assets/asset-management/all-assets"],
  ["cmdb-assets/asset-management/hardware-assets", "cmdb-assets/asset-management/all-assets"],
  ["cmdb-assets/asset-management/software-assets", "cmdb-assets/asset-management/all-assets"],
  ["cmdb-assets/asset-management/asset-import", "organization-users/user-management/user-import-history"],
  ["cmdb-assets/discovery/discovery-schedules", "cmdb-assets/discovery/discovery-configuration"],
  ["cmdb-assets/discovery/discovery-job-history", "cmdb-assets/discovery/discovery-configuration"],
  ["cmdb-assets/discovery/discovery-credentials", "cmdb-assets/discovery/discovery-configuration"],
  ["cmdb-assets/discovery/discovery-profiles", "cmdb-assets/discovery/discovery-configuration"],
  ["cmdb-assets/discovery/discovery-errors", "cmdb-assets/discovery/discovery-configuration"],
  ["cmdb-assets/discovery/discovery-reconciliation", "cmdb-assets/discovery/discovery-configuration"],
  // Teams & On-Call
  ["teams-on-call/edit-team", "teams-on-call/all-teams"],
  ["teams-on-call/team-members", "teams-on-call/all-teams"],
  ["teams-on-call/team-leads", "teams-on-call/all-teams"],
  ["teams-on-call/assignment-groups", "service-desk/assignment-groups"],
  ["teams-on-call/team-queues", "service-desk/my-organization-s-queues"],
  ["teams-on-call/workload-distribution", "dashboard/team-workload"],
  ["teams-on-call/escalation-schedules", "sla-service-performance/escalation-rules"],
  // Release Management
  ["release-management/release-overview", "release-management/all-releases"],
  ["release-management/release-templates", "release-management/all-releases"],
  ["release-management/release-plans", "release-management/all-releases"],
  ["release-management/release-calendars", "release-management/all-releases"],
  ["release-management/release-approval-rules", "workflow-automation/approval-workflows"],
  ["release-management/release-dependencies", "release-management/all-releases"],
  ["release-management/release-tasks", "release-management/all-releases"],
  ["release-management/release-history", "release-management/all-releases"],
  // Notifications & Communications
  ["notifications-communications/event-triggers", "notifications-communications/notification-rules"],
  ["notifications-communications/announcement-management", "notifications-communications/organization-announcements"],
  ["notifications-communications/escalation-notifications", "notifications-communications/notification-rules"],
  ["notifications-communications/sla-warning-notifications", "notifications-communications/notification-rules"],
  ["notifications-communications/incident-notifications", "notifications-communications/notification-rules"],
  ["notifications-communications/change-notifications", "notifications-communications/notification-rules"],
  // Vendor Management
  ["vendor-management/vendor-overview", "vendor-management/all-vendors"],
  ["vendor-management/vendor-profiles", "vendor-management/all-vendors"],
  ["vendor-management/vendor-contacts", "vendor-management/all-vendors"],
  ["vendor-management/vendor-contracts", "vendor-management/all-vendors"],
  ["vendor-management/vendor-services", "vendor-management/all-vendors"],
  ["vendor-management/vendor-slas", "vendor-management/all-vendors"],
  ["vendor-management/vendor-risk-records", "vendor-management/all-vendors"],
  ["vendor-management/vendor-related-incidents", "vendor-management/all-vendors"],
  ["vendor-management/vendor-reviews", "vendor-management/all-vendors"],
  ["vendor-management/vendor-documents", "vendor-management/all-vendors"],
  // Reports & Analytics
  ["reports-analytics/agent-workload", "dashboard/team-workload"],
  ["reports-analytics/csv-excel-export", "reports-analytics/export-history"],
  // Security & Audit
  ["security-audit/role-and-permission-changes", "security-audit/organization-audit-logs"],
  ["security-audit/privileged-action-history", "security-audit/organization-audit-logs"],
  ["security-audit/data-access-history", "security-audit/organization-audit-logs"],
  ["security-audit/access-review-history", "roles-access-control/access-governance/access-review-campaigns"],
  ["security-audit/export-activity", "reports-analytics/export-history"],
  ["security-audit/integration-security-events", "security-audit/security-alerts"],
  // Organization Settings (no backend reset/history endpoints)
  ["organization-settings/configuration-history", "security-audit/organization-audit-logs"],
  // New feature screens
  ["employee-center/employee-center", "employee-center"],
  ["request-management/universal-requests", "service-delivery/universal-requests"],
  ["service-desk/interactions", "service-delivery/interactions"],
];

export const ORGANIZATION_ADMIN_ROUTES: RouteObject[] = [
  {
    path: ORGANIZATION_ADMIN_BASE_PATH,
    element: <OrganizationAdminSurface />,
    children: [
      {
        index: true,
        element: <Navigate to={ORGANIZATION_ADMIN_HOME_PATH} replace />,
      },
      {
        path: "dashboard/setup-wizard",
        element: <OrganizationSetupWizardPage />,
      },
      // Self-referential aliases are leftovers from the old route table. They
      // redirect to the very same path and shadow the real API-connected
      // resource/detail screens declared later in this array, so skip them.
      ...LEAF_ALIASES.filter(([from, to]) => from !== to).map((redirect) => ({
        path: redirect[0],
        element: <Navigate to={`${ORGANIZATION_ADMIN_BASE_PATH}/${redirect[1]}`} replace />,
      })),
      // Customers & Customer Contacts — real, API-connected workspace.
      {
        path: "customers/customer-directory",
        element: <OrganizationCustomersDirectoryPage />,
      },
      {
        path: "customers/create-customer",
        element: <OrganizationCustomerCreatePage />,
      },
      {
        path: "customers/customer-contacts",
        element: <OrganizationCustomerContactsPage />,
      },
      {
        path: "customers/customer-portal-access",
        element: <OrganizationCustomerPortalAccessPage />,
      },
      {
        path: "customers/service-locations",
        element: <OrganizationCustomerSitesPage />,
      },
      {
        path: "customers/customer-ticket-history",
        element: <OrganizationCustomerTicketsPage />,
      },
      {
        path: "customers/:customerId",
        element: <OrganizationCustomerDetailPage />,
      },
      // Incident list — a data-connected workspace that uses the incident API.
      {
        path: "service-desk/all-service-desk-tickets",
        element: <IncidentListScreen />,
      },
      ...ORGANIZATION_RESOURCE_LISTS.map((config) => ({
        path: config.path.replace(/^\/organization\//, ""),
        element: <ResourceListScreen config={config} />,
      })),
      {
        path: "roles-access-control/access-governance/access-review-campaigns/:reviewId",
        element: <AccessReviewDetailPage />,
      },
      // Incident detail with full lifecycle actions (assign, resolve, comment, reopen).
      {
        path: "service-desk/all-service-desk-tickets/:incidentId",
        element: <IncidentDetailPage />,
      },
      // Incident detail from the canonical incident-management list.
      {
        path: "incident-management/all-incidents/:incidentId",
        element: <IncidentDetailPage />,
      },
      // Problem detail with full lifecycle actions (assign, resolve, comment, reopen).
      {
        path: "problem-management/all-problems/:id",
        element: <ProblemDetailScreen />,
      },
      // Change detail with full lifecycle actions (assign, implement, complete, rollback).
      {
        path: "change-management/all-change-requests/:id",
        element: <ChangeDetailScreen />,
      },
      // Service Request detail with full lifecycle actions.
      {
        path: "request-management/all-service-requests/:id",
        element: <ServiceRequestDetailScreen />,
      },
      // Asset detail with full lifecycle actions.
      {
        path: "cmdb-assets/asset-management/all-assets/:id",
        element: <AssetDetailScreen />,
      },
      // Major Incident detail.
      {
        path: "incident-management/major-incident-management/:id",
        element: <MajorIncidentDetailScreen />,
      },
      // Workflow detail.
      {
        path: "workflow-automation/workflow-definitions/:id",
        element: <WorkflowDetailScreen />,
      },
      // User detail.
      {
        path: "organization-users/user-management/all-users/:id",
        element: <UsersDetailScreen />,
      },
      // Role detail.
      {
        path: "roles-access-control/roles/all-roles/:id",
        element: <RolesDetailScreen />,
      },
      // Department detail.
      {
        path: "organization-users/organization-structure/departments/:id",
        element: <DepartmentDetailScreen />,
      },
      // SLA detail.
      {
        path: "sla-service-performance/sla-policies/:id",
        element: <SlaDetailScreen />,
      },
      // Customer detail.
      {
        path: "customers/customer-directory/:id",
        element: (
          <LegacyResourceDetailRedirect targetPath="/organization/customers" />
        ),
      },
      // Knowledge detail.
      {
        path: "service-catalog/knowledge-articles/:id",
        element: (
          <LegacyResourceDetailRedirect
            targetPath="/organization/knowledge-management/knowledge-articles"
          />
        ),
      },
      // Catalog detail.
      {
        path: "service-catalog/catalog-items/:id",
        element: <CatalogDetailScreen />,
      },
      // CI detail.
      {
        path: "cmdb-assets/cmdb/all-cis/:id",
        element: (
          <LegacyResourceDetailRedirect
            targetPath="/organization/cmdb-assets/cmdb/configuration-items"
          />
        ),
      },
      {
        path: "knowledge-management/knowledge-articles/:id",
        element: <KnowledgeArticleDetailRoute />,
      },
      {
        path: "cmdb-assets/cmdb/configuration-items/:id",
        element: <ConfigurationItemDetailRoute />,
      },
      // Organization Settings.
      {
        path: "organization-settings/organization-profile",
        element: <OrganizationSettingsScreen />,
      },
      // Interactions.
      {
        path: "service-delivery/interactions",
        element: <InteractionListScreen />,
      },
      {
        path: "service-delivery/interactions/:id",
        element: <InteractionDetailScreen />,
      },
      // Approvals.
      {
        path: "approvals/all-approvals",
        element: <ApprovalListScreen />,
      },
      {
        path: "approvals/all-approvals/:approvalId",
        element: <ApprovalDetailScreen />,
      },
      // Reports & Analytics.
      {
        path: "reports-analytics/reports",
        element: <ReportListScreen />,
      },
      {
        path: "reports-analytics/report-builder",
        element: <ReportBuilderScreen />,
      },
      {
        path: "reports-analytics/scheduled-reports",
        element: <ScheduledReportsScreen />,
      },
      {
        path: "reports-analytics/export-history",
        element: <ExportHistoryScreen />,
      },
      {
        path: "reports-analytics/saved-filters",
        element: <SavedFiltersScreen />,
      },
      {
        path: "reports-analytics/saved-views",
        element: <SavedViewsScreen />,
      },
      // Dashboard.
      {
        path: "dashboard/operational-summary",
        element: <OperationalDashboardScreen />,
      },
      {
        path: "dashboard/overdue-and-breached-slas",
        element: <SlaMonitorScreen />,
      },
      // Field Service work orders.
      {
        path: "field-service/work-orders",
        element: <WorkOrderListScreen />,
      },
      {
        path: "field-service/work-orders/:id",
        element: <WorkOrderDetailScreen />,
      },
      // Employee Center.
      {
        path: "employee-center",
        element: <EmployeeCenterScreen />,
      },
      // Universal Requests.
      {
        path: "service-delivery/universal-requests",
        element: <UniversalRequestListScreen />,
      },
      // Operations / NOC Workspace.
      {
        path: "operations/noc-workspace",
        element: <OperationsNOCScreen />,
      },
      ...ORGANIZATION_RESOURCE_LISTS.map((config) => ({
        path: config.path.replace(/^\/organization\//, "") + "/:recordId",
        element: <OrganizationResourceDetailScreen />,
      })),
      // Connected settings panels (GET/PUT forms over real endpoints).
      ...ORGANIZATION_RESOURCE_PANELS.map((config) => ({
        path: config.path.replace(/^\/organization\//, ""),
        element: <ConfigPanelScreen config={config} />,
      })),
      // Standalone screens (create forms, permission matrix).
      ...ORGANIZATION_SCREEN_ROUTES.map((route) => ({
        path: route.path,
        element: route.element,
      })),
    ],
  },
];
