import { useNavigate } from "react-router-dom";
import {
  useListCustomerPortalTicketsQuery,
  type Incident,
} from "@services/organizationadmin";
import { StatusBadge } from "@/screens/saas-admin/components/ui/StatusBadge";
import { Card, CardHeader, CardBody } from "@components/common/ui";
import { CustomerPortalShell } from "./CustomerPortalShell";
import { DataTable } from "@components/common/DataTable";
import type { Column } from "@components/common/DataTable";
import { formatDate } from "@/screens/saas-admin/components/resource/helpers";

interface CustomerTicket {
  id: string;
  number: string;
  title: string;
  statusKey: string;
  priorityKey: string;
  slaBreached: boolean;
  createdAt: string;
}

function toCustomerTicket(row: Incident): CustomerTicket {
  return {
    id: row.id,
    number: row.number,
    title: row.title,
    statusKey: row.statusKey,
    priorityKey: row.priorityKey,
    slaBreached: row.slaBreached,
    createdAt: row.createdAt,
  };
}

function formatPriority(p: string | undefined) {
  return p ? p.charAt(0).toUpperCase() + p.slice(1).toLowerCase() : "—";
}

export function CustomerDashboard() {
  const navigate = useNavigate();
  const {
    data: ticketsData,
    isLoading,
    isError,
  } = useListCustomerPortalTicketsQuery({ limit: 100 });
  const tickets = (ticketsData?.data ?? []).map(toCustomerTicket);

  const openTickets = tickets.filter(
    (ticket) => !["resolved", "closed"].includes(ticket.statusKey.toLowerCase()),
  );
  const resolvedTickets = tickets.filter(
    (ticket) => ["resolved", "closed"].includes(ticket.statusKey.toLowerCase()),
  );
  const breachedTickets = tickets.filter((ticket) => ticket.slaBreached);

  const ticketColumns: Column<CustomerTicket>[] = [
    {
      key: "number",
      header: "Ticket",
      render: (row) => (
        <button
          type="button"
          className="font-medium text-[hsl(var(--primary))] hover:underline"
          onClick={() => navigate(`/portal/tickets/${encodeURIComponent(row.id)}`)}
        >
          {row.number}
        </button>
      ),
    },
    {
      key: "title",
      header: "Title",
      render: (row) => (
        <button
          type="button"
          className="text-left hover:underline"
          onClick={() => navigate(`/portal/tickets/${encodeURIComponent(row.id)}`)}
        >
          {row.title}
        </button>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => <StatusBadge status={row.statusKey} />,
    },
    {
      key: "priority",
      header: "Priority",
      render: (row) => formatPriority(row.priorityKey),
    },
    {
      key: "createdAt",
      header: "Created",
      render: (row) => formatDate(row.createdAt),
    },
  ];

  return (
    <CustomerPortalShell>
      <div className="space-y-6">
        <header className="mb-6">
          <h1 className="text-2xl font-bold text-[hsl(var(--foreground))] tracking-tight">
            My Support Tickets
          </h1>
          <p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">
            Review ticket status and continue the conversation with your support team.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader title="Open Tickets" description={openTickets.length} />
            <CardBody>
              <p className="text-2xl font-bold text-[hsl(var(--foreground))]">
                {openTickets.length}
              </p>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Resolved Tickets" description={resolvedTickets.length} />
            <CardBody>
              <p className="text-2xl font-bold text-emerald-600">
                {resolvedTickets.length}
              </p>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="SLA Breached" description={breachedTickets.length} />
            <CardBody>
              <p className="text-2xl font-bold text-red-600">
                {breachedTickets.length}
              </p>
            </CardBody>
          </Card>
        </div>

        <div className="rounded-xl border border-[hsl(var(--border))] bg-card">
          {isError && (
            <div
              role="alert"
              className="m-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              Tickets could not be loaded. Please try again.
            </div>
          )}
          <div className="overflow-x-auto">
            <DataTable
              columns={ticketColumns}
              rows={tickets}
              rowKey={(row) => row.id}
              loading={isLoading}
              emptyTitle="No records found"
              emptyDescription="You have no tickets. Create a new ticket to report an issue."
            />
          </div>
        </div>
      </div>
    </CustomerPortalShell>
  );
}
