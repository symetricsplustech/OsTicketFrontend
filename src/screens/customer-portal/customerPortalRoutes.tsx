import type { RouteObject } from "react-router-dom";
import { Navigate } from "react-router-dom";
import { CustomerPortalShell } from "./CustomerPortalShell";
import { CustomerDashboard } from "./CustomerDashboard";
import { CustomerCreateTicket } from "./CustomerCreateTicket";
import { CustomerTicketDetail } from "./CustomerTicketDetail";

const CUSTOMER_PORTAL_BASE_PATH = "/portal";

export const CUSTOMER_PORTAL_ROUTES: RouteObject[] = [
  {
    path: CUSTOMER_PORTAL_BASE_PATH,
    element: <Navigate to="/portal/dashboard" replace />,
  },
  {
    path: "/portal/dashboard",
    element: (
      <CustomerPortalShell>
        <CustomerDashboard />
      </CustomerPortalShell>
    ),
  },
  {
    path: "/portal/tickets",
    element: (
      <CustomerPortalShell>
        <CustomerDashboard />
      </CustomerPortalShell>
    ),
  },
  {
    path: "/portal/tickets/create",
    element: <CustomerCreateTicket />,
  },
  {
    path: "/portal/tickets/:incidentId",
    element: <CustomerTicketDetail />,
  },
];
