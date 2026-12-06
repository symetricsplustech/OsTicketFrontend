import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronRight, Clock, Phone, Mail, MessageCircle, HelpCircle } from "lucide-react";
import { BaseScreen } from "@layouts";
import { Button } from "@components/common/ui";
import { Badge } from "@components/common/Badge";

const CHANNEL_VARIANT: Record<string, string> = {
  PHONE: "info",
  EMAIL: "success",
  CHAT: "warning",
  WALKUP: "muted",
  PORTAL: "info",
};

const INTERACTION_STATUS: Record<string, string> = {
  OPEN: "info",
  IN_PROGRESS: "warning",
  RESOLVED: "success",
  CLOSED: "muted",
  TRANSFERRED: "danger",
};

export function InteractionListScreen() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [channelFilter, setChannelFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const handleBack = () => navigate("/organization/service-desk/all-service-desk-tickets");

  return (
    <BaseScreen
      title="Interactions"
      description="Capture and manage phone, email, chat and walk-up interactions"
      breadcrumbs={[{ label: "Service Delivery" }, { label: "Interactions" }]}
      backTo="/organization/service-desk/all-service-desk-tickets"
      backLabel="Back to Service Desk"
      primaryAction={{
        label: "New Interaction",
        onClick: () => {},
      }}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">All Interactions</h2>
              <p className="text-sm text-slate-500">
                View and manage all customer interactions across channels
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-4 mb-4">
              <div className="flex-1">
                <input
                  type="text"
                  placeholder="Search interactions…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
                />
              </div>
              <select
                value={channelFilter}
                onChange={(e) => setChannelFilter(e.target.value)}
                className="p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
              >
                <option value="">All Channels</option>
                <option value="PHONE">Phone</option>
                <option value="EMAIL">Email</option>
                <option value="CHAT">Chat</option>
                <option value="WALKUP">Walk-up</option>
                <option value="PORTAL">Portal</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
              >
                <option value="">All Status</option>
                <option value="OPEN">Open</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="RESOLVED">Resolved</option>
                <option value="CLOSED">Closed</option>
              </select>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Interaction
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Channel
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Status
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Caller
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Duration
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-500 uppercase">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500 text-sm">
                      No interactions found
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">
              Quick Create
            </h3>
            <div className="space-y-3">
              <Button

                className="w-full text-left justify-between variant-outline" disabled title="Not yet available">
                <Phone className="h-4 w-4 mr-2" />
                Phone Call
              </Button>
              <Button

                className="w-full text-left justify-between variant-outline" disabled title="Not yet available">
                <Mail className="h-4 w-4 mr-2" />
                Email
              </Button>
              <Button

                className="w-full text-left justify-between variant-outline" disabled title="Not yet available">
                <MessageCircle className="h-4 w-4 mr-2" />
                Chat
              </Button>
              <Button

                className="w-full text-left justify-between variant-outline" disabled title="Not yet available">
                <HelpCircle className="h-4 w-4 mr-2" />
                Walk-up
              </Button>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">
              Channel Legend
            </h3>
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <Badge variant="info">Phone</Badge>
                <span className="text-xs text-slate-600">Voice interaction</span>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant="success">Email</Badge>
                <span className="text-xs text-slate-600">Email interaction</span>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant="warning">Chat</Badge>
                <span className="text-xs text-slate-600">Live chat</span>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant="muted">Walk-up</Badge>
                <span className="text-xs text-slate-600">In-person visit</span>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant="info">Portal</Badge>
                <span className="text-xs text-slate-600">Customer portal</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </BaseScreen>
  );
}

export default InteractionListScreen;
