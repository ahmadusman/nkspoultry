import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import PageHeader from "../components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import FormModal from "../components/FormModal";
import StatusBadge from "../components/StatusBadge";
import DataTable from "../components/DataTable";
import { Plus, ShieldCheck, Users } from "lucide-react";
import { useFarmAccess } from "../hooks/useFarmAccess";

const ROLE_PERMISSIONS = {
  admin: {
    label: "Owner (Admin)",
    permissions: [
      { feature: "Financial Reports", access: "Full Access" },
      { feature: "Inventory Procurement", access: "Approve" },
      { feature: "Daily Data Entry", access: "View / Audit" },
      { feature: "Role Management", access: "Yes" },
      { feature: "Settings / Configuration", access: "Yes" },
    ],
  },
  manager: {
    label: "Manager",
    permissions: [
      { feature: "Financial Reports", access: "View Only" },
      { feature: "Inventory Procurement", access: "Request / Update" },
      { feature: "Daily Data Entry", access: "Edit" },
      { feature: "Role Management", access: "No" },
      { feature: "Settings / Configuration", access: "Yes" },
    ],
  },
  supervisor: {
    label: "Supervisor",
    permissions: [
      { feature: "Financial Reports", access: "No Access" },
      { feature: "Inventory Procurement", access: "View Only" },
      { feature: "Daily Data Entry", access: "Create" },
      { feature: "Role Management", access: "No" },
      { feature: "Settings / Configuration", access: "No" },
    ],
  },
};

export default function Staff() {
  const [users, setUsers] = useState([]);
  const [farms, setFarms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [rbacOpen, setRbacOpen] = useState(false);
  const [form, setForm] = useState({ email: "", role: "supervisor", farm_id: "" });
  const [inviting, setInviting] = useState(false);
  const [inviteMsg, setInviteMsg] = useState("");
  const { currentUser } = useAuth();

  const isAdmin = true; // All authenticated app users can access Staff management
  const { assignedFarmId } = useFarmAccess();
  const visibleUsers = assignedFarmId ? users.filter(u => u.farm_id === assignedFarmId || u.id === currentUser?.id) : users;

  const load = () =>
    Promise.all([base44.entities.User.list(), base44.entities.Farm.list()])
      .then(([u, f]) => { setUsers(u); setFarms(f); setLoading(false); });

  useEffect(() => { load(); }, []);

  const invite = async () => {
    if (!form.email) return;
    setInviting(true);
    setInviteMsg("");
    try {
      await base44.users.inviteUser(form.email, form.role);
      setInviteMsg(`Invitation sent to ${form.email}`);
      setForm({ email: "", role: "supervisor", farm_id: "" });
      setTimeout(() => { setModalOpen(false); setInviteMsg(""); load(); }, 1500);
    } catch (e) {
      setInviteMsg("Failed to send invite: " + e.message);
    }
    setInviting(false);
  };

  const updateRole = async (userId, newRole) => {
    await base44.entities.User.update(userId, { role: newRole });
    load();
  };

  const roleColor = {
    admin: "bg-purple-50 text-purple-700 border border-purple-200",
    manager: "bg-blue-50 text-blue-700 border border-blue-200",
    supervisor: "bg-amber-50 text-amber-700 border border-amber-200",
  };

  const farmName = id => farms.find(f => f.id === id)?.name || "—";

  const columns = [
    { key: "full_name", label: "Name" },
    { key: "email", label: "Email" },
    {
      key: "farm_id", label: "Assigned Farm", render: (v, row) =>
        row.id !== currentUser?.id ? (
          <Select value={v || "__none__"} onValueChange={val => base44.entities.User.update(row.id, { farm_id: val === "__none__" ? "" : val }).then(load)}>
            <SelectTrigger className="h-7 text-xs w-36">
              <SelectValue placeholder="No farm" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__none__">No farm</SelectItem>
              {farms.map(f => <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}
            </SelectContent>
          </Select>
        ) : <span className="text-sm">{farmName(v)}</span>,
    },
    {
      key: "role", label: "Role", render: (v, row) =>
        isAdmin && row.id !== currentUser?.id ? (
          <Select value={v || "supervisor"} onValueChange={(r) => updateRole(row.id, r)}>
            <SelectTrigger className={`h-7 text-xs w-32 ${roleColor[v] || ""}`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="admin">Owner (Admin)</SelectItem>
              <SelectItem value="manager">Manager</SelectItem>
              <SelectItem value="supervisor">Supervisor</SelectItem>
            </SelectContent>
          </Select>
        ) : (
          <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium ${roleColor[v] || "bg-gray-100 text-gray-600"}`}>
            {ROLE_PERMISSIONS[v]?.label || v || "—"}
          </span>
        ),
    },
    { key: "created_date", label: "Joined", render: v => v ? new Date(v).toLocaleDateString() : "—" },
  ];



  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-7 h-7 border-4 border-border border-t-primary rounded-full animate-spin" /></div>;

  return (
    <div className="p-6">
      <PageHeader
        title="Staff Management"
        subtitle={`${users.length} user(s) in the system`}
        actions={
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setRbacOpen(true)}>
              <ShieldCheck className="w-4 h-4 mr-1" /> Permissions
            </Button>
            <Button size="sm" onClick={() => setModalOpen(true)}>
              <Plus className="w-4 h-4 mr-1" /> Invite Staff
            </Button>
          </div>
        }
      />

      <DataTable columns={columns} data={visibleUsers} searchKey="email" />

      {/* Invite Modal */}
      <FormModal open={modalOpen} onClose={setModalOpen} title="Invite Staff Member">
        <div className="grid gap-4 mt-2">
          <div>
            <Label>Email Address *</Label>
            <Input
              type="email"
              placeholder="staff@example.com"
              value={form.email}
              onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
              className="mt-1"
            />
          </div>
          <div>
            <Label>Role *</Label>
            <Select value={form.role} onValueChange={v => setForm(p => ({ ...p, role: v }))}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="manager">Manager</SelectItem>
                <SelectItem value="supervisor">Supervisor</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Assigned Farm</Label>
            <Select value={form.farm_id || "__none__"} onValueChange={v => setForm(p => ({ ...p, farm_id: v === "__none__" ? "" : v }))}>
              <SelectTrigger className="mt-1"><SelectValue placeholder="No specific farm" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">No specific farm</SelectItem>
                {farms.map(f => <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          {/* Role summary */}
          <div className="bg-muted/40 rounded-lg p-3 text-sm">
            <p className="font-semibold mb-2 text-foreground">{ROLE_PERMISSIONS[form.role]?.label} Permissions:</p>
            <ul className="space-y-1">
              {ROLE_PERMISSIONS[form.role]?.permissions.map(p => (
                <li key={p.feature} className="flex justify-between text-xs">
                  <span className="text-muted-foreground">{p.feature}</span>
                  <span className="font-medium text-foreground">{p.access}</span>
                </li>
              ))}
            </ul>
          </div>
          {inviteMsg && <p className={`text-sm ${inviteMsg.startsWith("Failed") ? "text-destructive" : "text-primary"}`}>{inviteMsg}</p>}
        </div>
        <div className="flex justify-end gap-2 mt-6">
          <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
          <Button onClick={invite} disabled={inviting}>{inviting ? "Sending..." : "Send Invite"}</Button>
        </div>
      </FormModal>

      {/* RBAC Overview Modal */}
      <FormModal open={rbacOpen} onClose={setRbacOpen} title="Role-Based Access Control (RBAC)">
        <div className="overflow-x-auto mt-2">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-2 pr-4 font-semibold text-muted-foreground">Feature</th>
                <th className="text-left py-2 px-4 font-semibold text-purple-600">Owner (Admin)</th>
                <th className="text-left py-2 px-4 font-semibold text-blue-600">Manager</th>
                <th className="text-left py-2 px-4 font-semibold text-amber-600">Supervisor</th>
              </tr>
            </thead>
            <tbody>
              {ROLE_PERMISSIONS.admin.permissions.map((p, i) => (
                <tr key={p.feature} className="border-b border-border last:border-0">
                  <td className="py-2.5 pr-4 font-medium text-foreground">{p.feature}</td>
                  <td className="py-2.5 px-4 text-muted-foreground">{ROLE_PERMISSIONS.admin.permissions[i].access}</td>
                  <td className="py-2.5 px-4 text-muted-foreground">{ROLE_PERMISSIONS.manager.permissions[i].access}</td>
                  <td className="py-2.5 px-4 text-muted-foreground">{ROLE_PERMISSIONS.supervisor.permissions[i].access}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex justify-end mt-6">
          <Button variant="outline" onClick={() => setRbacOpen(false)}>Close</Button>
        </div>
      </FormModal>
    </div>
  );
}