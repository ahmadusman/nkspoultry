import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import PageHeader from "../components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import FormModal from "../components/FormModal";
import DataTable from "../components/DataTable";
import { Plus, ShieldCheck, DollarSign, CheckCircle, Clock, Pencil } from "lucide-react";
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
  const [inviteOpen, setInviteOpen] = useState(false);
  const [rbacOpen, setRbacOpen] = useState(false);
  const [salaryOpen, setSalaryOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [inviteForm, setInviteForm] = useState({ email: "", role: "supervisor", farm_id: "" });
  const [inviting, setInviting] = useState(false);
  const [inviteMsg, setInviteMsg] = useState("");
  const [editForm, setEditForm] = useState({ joining_date: "", monthly_salary: "", farm_id: "" });
  const { currentUser } = useAuth();
  const { assignedFarmId } = useFarmAccess();

  const visibleUsers = assignedFarmId
    ? users.filter(u => u.farm_id === assignedFarmId || u.id === currentUser?.id)
    : users;

  const load = () =>
    Promise.all([base44.entities.User.list(), base44.entities.Farm.list()])
      .then(([u, f]) => { setUsers(u); setFarms(f); setLoading(false); });

  useEffect(() => { load(); }, []);

  const invite = async () => {
    if (!inviteForm.email) return;
    setInviting(true);
    setInviteMsg("");
    try {
      await base44.users.inviteUser(inviteForm.email, inviteForm.role);
      setInviteMsg(`Invitation sent to ${inviteForm.email}`);
      setInviteForm({ email: "", role: "supervisor", farm_id: "" });
      setTimeout(() => { setInviteOpen(false); setInviteMsg(""); load(); }, 1500);
    } catch (e) {
      setInviteMsg("Failed to send invite: " + e.message);
    }
    setInviting(false);
  };

  const updateRole = async (userId, newRole) => {
    await base44.entities.User.update(userId, { role: newRole });
    load();
  };

  const openEdit = (user) => {
    setSelectedUser(user);
    setEditForm({
      joining_date: user.joining_date || "",
      monthly_salary: user.monthly_salary || "",
      farm_id: user.farm_id || "",
    });
    setEditOpen(true);
  };

  const saveEdit = async () => {
    await base44.entities.User.update(selectedUser.id, {
      joining_date: editForm.joining_date || null,
      monthly_salary: editForm.monthly_salary ? Number(editForm.monthly_salary) : null,
      farm_id: editForm.farm_id || null,
    });
    setEditOpen(false);
    load();
  };

  const openSalary = (user) => {
    setSelectedUser(user);
    setSalaryOpen(true);
  };

  const markPaid = async () => {
    const today = new Date().toISOString().split("T")[0];
    // Create an expense record
    await base44.entities.Expense.create({
      farm_id: selectedUser.farm_id || farms[0]?.id || "",
      expense_date: today,
      category: "labor",
      expense_type: "opex",
      description: `Salary - ${selectedUser.full_name || selectedUser.email}`,
      amount: selectedUser.monthly_salary || 0,
      vendor: selectedUser.full_name || selectedUser.email,
      notes: `Monthly salary payment for ${selectedUser.full_name || selectedUser.email}`,
    });
    await base44.entities.User.update(selectedUser.id, {
      salary_status: "paid",
      last_paid_date: today,
    });
    setSalaryOpen(false);
    load();
  };

  const markUnpaid = async () => {
    await base44.entities.User.update(selectedUser.id, { salary_status: "unpaid" });
    setSalaryOpen(false);
    load();
  };

  const roleColor = {
    admin: "bg-purple-50 text-purple-700 border border-purple-200",
    manager: "bg-blue-50 text-blue-700 border border-blue-200",
    supervisor: "bg-amber-50 text-amber-700 border border-amber-200",
  };

  const farmName = id => farms.find(f => f.id === id)?.name || "—";

  // Summary
  const totalSalaryBill = visibleUsers.reduce((s, u) => s + (u.monthly_salary || 0), 0);
  const unpaidCount = visibleUsers.filter(u => u.salary_status !== "paid" && u.monthly_salary).length;
  const unpaidTotal = visibleUsers.filter(u => u.salary_status !== "paid").reduce((s, u) => s + (u.monthly_salary || 0), 0);

  const columns = [
    { key: "full_name", label: "Name", render: v => v || "—" },
    { key: "email", label: "Email" },
    {
      key: "role", label: "Role", render: (v, row) =>
        row.id !== currentUser?.id ? (
          <Select value={v || "supervisor"} onValueChange={(r) => updateRole(row.id, r)}>
            <SelectTrigger className={`h-7 text-xs w-32 ${roleColor[v] || ""}`}><SelectValue /></SelectTrigger>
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
    {
      key: "farm_id", label: "Farm", render: (v) => <span className="text-sm">{farmName(v)}</span>,
    },
    {
      key: "joining_date", label: "Joined",
      render: v => v ? new Date(v).toLocaleDateString() : <span className="text-muted-foreground text-xs">Not set</span>,
    },
    {
      key: "monthly_salary", label: "Salary",
      render: (v, row) => {
        if (!v) return <span className="text-muted-foreground text-xs">Not set</span>;
        const paid = row.salary_status === "paid";
        return (
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-medium">PKR {Number(v).toLocaleString()}</span>
            <span className={`text-xs font-medium ${paid ? "text-emerald-600" : "text-amber-600"}`}>
              {paid ? `✓ Paid` : "⏳ Unpaid"}
            </span>
            {row.last_paid_date && <span className="text-xs text-muted-foreground">Last: {new Date(row.last_paid_date).toLocaleDateString()}</span>}
          </div>
        );
      },
    },
    {
      key: "id", label: "Actions", sortable: false,
      render: (id, row) => (
        <div className="flex gap-2">
          <button onClick={() => openEdit(row)} className="text-muted-foreground hover:text-foreground" title="Edit details">
            <Pencil className="w-4 h-4" />
          </button>
          {row.monthly_salary ? (
            <button onClick={() => openSalary(row)} className="text-muted-foreground hover:text-primary" title="Manage salary">
              <DollarSign className="w-4 h-4" />
            </button>
          ) : null}
        </div>
      ),
    },
  ];

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-7 h-7 border-4 border-border border-t-primary rounded-full animate-spin" /></div>;

  return (
    <div className="p-6">
      <PageHeader
        title="Staff Management"
        subtitle={`${visibleUsers.length} staff member(s)`}
        actions={
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setRbacOpen(true)}>
              <ShieldCheck className="w-4 h-4 mr-1" /> Permissions
            </Button>
            <Button size="sm" onClick={() => setInviteOpen(true)}>
              <Plus className="w-4 h-4 mr-1" /> Invite Staff
            </Button>
          </div>
        }
      />

      {/* Salary Summary */}
      <div className="flex flex-wrap gap-3 mb-5">
        <div className="flex items-center gap-2 bg-card border border-border rounded-xl px-4 py-2">
          <DollarSign className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-medium">Monthly Bill: <span className="text-foreground">PKR {totalSalaryBill.toLocaleString()}</span></span>
        </div>
        <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2">
          <Clock className="w-4 h-4 text-amber-600" />
          <span className="text-sm font-medium text-amber-700">{unpaidCount} Unpaid — PKR {unpaidTotal.toLocaleString()}</span>
        </div>
      </div>

      <DataTable columns={columns} data={visibleUsers} searchKey="email" />

      {/* Edit Staff Details Modal */}
      <FormModal open={editOpen} onClose={setEditOpen} title={`Edit: ${selectedUser?.full_name || selectedUser?.email}`}>
        <div className="grid grid-cols-2 gap-4 mt-2">
          <div className="col-span-2">
            <Label>Assigned Farm</Label>
            <Select value={editForm.farm_id || "__none__"} onValueChange={v => setEditForm(p => ({ ...p, farm_id: v === "__none__" ? "" : v }))}>
              <SelectTrigger className="mt-1"><SelectValue placeholder="No specific farm" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">No specific farm</SelectItem>
                {farms.map(f => <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Joining Date</Label>
            <Input type="date" value={editForm.joining_date} onChange={e => setEditForm(p => ({ ...p, joining_date: e.target.value }))} className="mt-1" />
          </div>
          <div>
            <Label>Monthly Salary (PKR)</Label>
            <Input type="number" min="0" value={editForm.monthly_salary} onChange={e => setEditForm(p => ({ ...p, monthly_salary: e.target.value }))} className="mt-1" placeholder="e.g. 25000" />
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-6">
          <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
          <Button onClick={saveEdit}>Save Changes</Button>
        </div>
      </FormModal>

      {/* Salary Payment Modal */}
      <FormModal open={salaryOpen} onClose={setSalaryOpen} title="Salary Payment">
        {selectedUser && (
          <div className="mt-2 space-y-4">
            <div className="bg-muted/40 rounded-xl p-4 space-y-2">
              <p className="font-semibold text-foreground">{selectedUser.full_name || selectedUser.email}</p>
              <p className="text-sm text-muted-foreground">Role: {ROLE_PERMISSIONS[selectedUser.role]?.label || selectedUser.role}</p>
              <p className="text-sm">Monthly Salary: <span className="font-semibold text-foreground">PKR {Number(selectedUser.monthly_salary || 0).toLocaleString()}</span></p>
              <p className="text-sm">
                Current Status:{" "}
                {selectedUser.salary_status === "paid"
                  ? <span className="text-emerald-600 font-medium">✓ Paid</span>
                  : <span className="text-amber-600 font-medium">⏳ Unpaid (in credits)</span>}
              </p>
              {selectedUser.last_paid_date && (
                <p className="text-xs text-muted-foreground">Last paid: {new Date(selectedUser.last_paid_date).toLocaleDateString()}</p>
              )}
            </div>
            {selectedUser.salary_status !== "paid" ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-sm text-emerald-800">
                <p className="font-medium mb-1">Mark as Paid?</p>
                <p className="text-xs">This will create an expense record of <strong>PKR {Number(selectedUser.monthly_salary || 0).toLocaleString()}</strong> under Labor category and mark salary as paid.</p>
              </div>
            ) : (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm text-amber-800">
                <p className="font-medium mb-1">Mark as Unpaid?</p>
                <p className="text-xs">This will revert the salary to unpaid / pending credit status.</p>
              </div>
            )}
            <div className="flex justify-end gap-2 mt-4">
              <Button variant="outline" onClick={() => setSalaryOpen(false)}>Cancel</Button>
              {selectedUser.salary_status !== "paid" ? (
                <Button onClick={markPaid} className="bg-emerald-600 hover:bg-emerald-700">
                  <CheckCircle className="w-4 h-4 mr-1" /> Mark Paid & Add Expense
                </Button>
              ) : (
                <Button variant="destructive" onClick={markUnpaid}>
                  Mark as Unpaid
                </Button>
              )}
            </div>
          </div>
        )}
      </FormModal>

      {/* Invite Modal */}
      <FormModal open={inviteOpen} onClose={setInviteOpen} title="Invite Staff Member">
        <div className="grid gap-4 mt-2">
          <div>
            <Label>Email Address *</Label>
            <Input type="email" placeholder="staff@example.com" value={inviteForm.email}
              onChange={e => setInviteForm(p => ({ ...p, email: e.target.value }))} className="mt-1" />
          </div>
          <div>
            <Label>Role *</Label>
            <Select value={inviteForm.role} onValueChange={v => setInviteForm(p => ({ ...p, role: v }))}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="manager">Manager</SelectItem>
                <SelectItem value="supervisor">Supervisor</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="bg-muted/40 rounded-lg p-3 text-sm">
            <p className="font-semibold mb-2 text-foreground">{ROLE_PERMISSIONS[inviteForm.role]?.label} Permissions:</p>
            <ul className="space-y-1">
              {ROLE_PERMISSIONS[inviteForm.role]?.permissions.map(p => (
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
          <Button variant="outline" onClick={() => setInviteOpen(false)}>Cancel</Button>
          <Button onClick={invite} disabled={inviting}>{inviting ? "Sending..." : "Send Invite"}</Button>
        </div>
      </FormModal>

      {/* RBAC Modal */}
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