import { useEffect, useState, useCallback } from "react";
import { base44 } from "@/api/base44Client";
import PageHeader from "../components/PageHeader";
import FormModal from "../components/FormModal";
import StatusBadge from "../components/StatusBadge";
import MobileSelect from "../components/MobileSelect";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Plus, Pencil, Trash2, DollarSign, CheckCircle, Clock, Users, AlertCircle
} from "lucide-react";

const DESIGNATIONS = ["labour", "driver", "cleaner", "caretaker", "watchman", "technician", "other"];

const empty = {
  farm_id: "", full_name: "", cnic: "", phone: "", address: "",
  designation: "labour", joining_date: "", monthly_salary: "",
  salary_status: "unpaid", status: "active", emergency_contact: "", notes: ""
};

export default function HR() {
  const [employees, setEmployees] = useState([]);
  const [farms, setFarms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [salaryOpen, setSalaryOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(empty);
  const [filterFarm, setFilterFarm] = useState("all");
  const [filterDesig, setFilterDesig] = useState("all");

  const load = useCallback(() =>
    Promise.all([
      base44.entities.Employee.list("-created_date"),
      base44.entities.Farm.list()
    ]).then(([e, f]) => { setEmployees(e); setFarms(f); setLoading(false); }), []);

  useEffect(() => { load(); }, [load]);

  const openAdd = () => { setForm(empty); setEditing(null); setModalOpen(true); };
  const openEdit = (row) => {
    setForm({ ...row, monthly_salary: row.monthly_salary ?? "" });
    setEditing(row.id);
    setModalOpen(true);
  };

  const save = async () => {
    const data = { ...form, monthly_salary: form.monthly_salary !== "" ? Number(form.monthly_salary) : null };
    setModalOpen(false);
    if (editing) {
      await base44.entities.Employee.update(editing, data);
    } else {
      await base44.entities.Employee.create(data);
    }
    load();
  };

  const del = async (id) => {
    if (!confirm("Remove this employee record?")) return;
    await base44.entities.Employee.delete(id);
    load();
  };

  const openSalary = (emp) => { setSelected(emp); setSalaryOpen(true); };

  const markPaid = async () => {
    const today = new Date().toISOString().split("T")[0];
    await base44.entities.Expense.create({
      farm_id: selected.farm_id || farms[0]?.id || "",
      expense_date: today,
      category: "labor",
      expense_type: "opex",
      description: `Salary - ${selected.full_name} (${selected.designation})`,
      amount: selected.monthly_salary || 0,
      vendor: selected.full_name,
      notes: `Monthly salary for ${selected.full_name}`,
    });
    await base44.entities.Employee.update(selected.id, {
      salary_status: "paid",
      last_paid_date: today,
    });
    setSalaryOpen(false);
    load();
  };

  const markUnpaid = async () => {
    await base44.entities.Employee.update(selected.id, { salary_status: "unpaid" });
    setSalaryOpen(false);
    load();
  };

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const farmName = id => farms.find(f => f.id === id)?.name || "—";

  const filtered = employees.filter(e => {
    if (filterFarm !== "all" && e.farm_id !== filterFarm) return false;
    if (filterDesig !== "all" && e.designation !== filterDesig) return false;
    return true;
  });

  const totalBill = filtered.reduce((s, e) => s + (e.monthly_salary || 0), 0);
  const unpaidTotal = filtered.filter(e => e.salary_status !== "paid").reduce((s, e) => s + (e.monthly_salary || 0), 0);
  const unpaidCount = filtered.filter(e => e.salary_status !== "paid" && e.monthly_salary).length;
  const activeCount = filtered.filter(e => e.status === "active").length;

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-7 h-7 border-4 border-border border-t-primary rounded-full animate-spin" /></div>;

  return (
    <div className="p-6">
      <PageHeader
        title="HR — Farm Employees"
        subtitle={`${activeCount} active employees · No login access`}
        actions={<Button size="sm" onClick={openAdd}><Plus className="w-4 h-4 mr-1" />Add Employee</Button>}
      />

      {/* Note banner */}
      <div className="flex items-start gap-2 bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 mb-5">
        <AlertCircle className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
        <p className="text-sm text-blue-800">
          <strong>HR Records only</strong> — Employees listed here (labours, drivers, etc.) do not have app login access.
          For staff with login access (Managers, Supervisors), go to <strong>Staff Management</strong>.
        </p>
      </div>

      {/* Summary */}
      <div className="flex flex-wrap gap-3 mb-5">
        <div className="flex items-center gap-2 bg-card border border-border rounded-xl px-4 py-2">
          <Users className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-medium">{activeCount} Active Employees</span>
        </div>
        <div className="flex items-center gap-2 bg-card border border-border rounded-xl px-4 py-2">
          <DollarSign className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-medium">Monthly Bill: <strong>PKR {totalBill.toLocaleString()}</strong></span>
        </div>
        {unpaidCount > 0 && (
          <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2">
            <Clock className="w-4 h-4 text-amber-600" />
            <span className="text-sm font-medium text-amber-700">{unpaidCount} Unpaid — PKR {unpaidTotal.toLocaleString()}</span>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-4">
        <div className="w-48">
          <MobileSelect value={filterFarm} onValueChange={setFilterFarm} placeholder="All Farms"
            options={[{ value: "all", label: "All Farms" }, ...farms.map(f => ({ value: f.id, label: f.name }))]} />
        </div>
        <div className="w-48">
          <MobileSelect value={filterDesig} onValueChange={setFilterDesig} placeholder="All Designations"
            options={[{ value: "all", label: "All Designations" }, ...DESIGNATIONS.map(d => ({ value: d, label: d.charAt(0).toUpperCase() + d.slice(1) }))]} />
        </div>
      </div>

      {/* Table */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                {["Name", "CNIC", "Phone", "Farm", "Designation", "Joined", "Salary", "Salary Status", "Status", "Actions"].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={10} className="px-4 py-12 text-center text-muted-foreground">No employees found</td></tr>
              ) : filtered.map((emp, i) => (
                <tr key={emp.id || i} className="border-b border-border last:border-0 hover:bg-muted/20">
                  <td className="px-4 py-3 font-medium">{emp.full_name}</td>
                  <td className="px-4 py-3 text-muted-foreground">{emp.cnic || "—"}</td>
                  <td className="px-4 py-3">{emp.phone || "—"}</td>
                  <td className="px-4 py-3">{farmName(emp.farm_id)}</td>
                  <td className="px-4 py-3 capitalize">{emp.designation || "—"}</td>
                  <td className="px-4 py-3">{emp.joining_date ? new Date(emp.joining_date).toLocaleDateString() : "—"}</td>
                  <td className="px-4 py-3">{emp.monthly_salary ? `PKR ${Number(emp.monthly_salary).toLocaleString()}` : "—"}</td>
                  <td className="px-4 py-3">
                    {emp.monthly_salary ? (
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium border ${emp.salary_status === "paid" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-amber-50 text-amber-700 border-amber-200"}`}>
                        {emp.salary_status === "paid" ? <CheckCircle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                        {emp.salary_status === "paid" ? "Paid" : "Unpaid"}
                      </span>
                    ) : "—"}
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={emp.status} /></td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button onClick={() => openEdit(emp)} className="text-muted-foreground hover:text-foreground"><Pencil className="w-4 h-4" /></button>
                      {emp.monthly_salary && (
                        <button onClick={() => openSalary(emp)} className="text-muted-foreground hover:text-primary"><DollarSign className="w-4 h-4" /></button>
                      )}
                      <button onClick={() => del(emp.id)} className="text-muted-foreground hover:text-destructive"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      <FormModal open={modalOpen} onClose={setModalOpen} title={editing ? "Edit Employee" : "Add Employee"}>
        <div className="grid grid-cols-2 gap-4 mt-2">
          <div className="col-span-2">
            <Label>Farm *</Label>
            <MobileSelect className="mt-1" value={form.farm_id} onValueChange={v => set("farm_id", v)} placeholder="Select farm"
              options={farms.map(f => ({ value: f.id, label: f.name }))} />
          </div>
          <div className="col-span-2">
            <Label>Full Name *</Label>
            <Input value={form.full_name} onChange={e => set("full_name", e.target.value)} className="mt-1" placeholder="e.g. Muhammad Aslam" />
          </div>
          <div>
            <Label>Designation *</Label>
            <MobileSelect className="mt-1" value={form.designation} onValueChange={v => set("designation", v)} placeholder="Select"
              options={DESIGNATIONS.map(d => ({ value: d, label: d.charAt(0).toUpperCase() + d.slice(1) }))} />
          </div>
          <div>
            <Label>Status</Label>
            <MobileSelect className="mt-1" value={form.status} onValueChange={v => set("status", v)} placeholder="Status"
              options={[{ value: "active", label: "Active" }, { value: "inactive", label: "Inactive" }, { value: "terminated", label: "Terminated" }]} />
          </div>
          <div>
            <Label>CNIC / ID Number</Label>
            <Input value={form.cnic} onChange={e => set("cnic", e.target.value)} className="mt-1" placeholder="e.g. 35201-1234567-1" />
          </div>
          <div>
            <Label>Phone</Label>
            <Input value={form.phone} onChange={e => set("phone", e.target.value)} className="mt-1" placeholder="e.g. 0300-1234567" />
          </div>
          <div>
            <Label>Joining Date</Label>
            <Input type="date" value={form.joining_date} onChange={e => set("joining_date", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Monthly Salary (PKR)</Label>
            <Input type="number" min="0" value={form.monthly_salary} onChange={e => set("monthly_salary", e.target.value)} className="mt-1" placeholder="e.g. 18000" />
          </div>
          <div>
            <Label>Emergency Contact</Label>
            <Input value={form.emergency_contact} onChange={e => set("emergency_contact", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Address</Label>
            <Input value={form.address} onChange={e => set("address", e.target.value)} className="mt-1" />
          </div>
          <div className="col-span-2">
            <Label>Notes</Label>
            <Input value={form.notes} onChange={e => set("notes", e.target.value)} className="mt-1" />
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-6">
          <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
          <Button onClick={save}>{editing ? "Update" : "Add"} Employee</Button>
        </div>
      </FormModal>

      {/* Salary Modal */}
      <FormModal open={salaryOpen} onClose={setSalaryOpen} title="Salary Payment">
        {selected && (
          <div className="mt-2 space-y-4">
            <div className="bg-muted/40 rounded-xl p-4 space-y-1">
              <p className="font-semibold">{selected.full_name}</p>
              <p className="text-sm text-muted-foreground capitalize">{selected.designation} · {farmName(selected.farm_id)}</p>
              <p className="text-sm">Monthly Salary: <strong>PKR {Number(selected.monthly_salary || 0).toLocaleString()}</strong></p>
              <p className="text-sm">Status: {selected.salary_status === "paid"
                ? <span className="text-emerald-600 font-medium">✓ Paid</span>
                : <span className="text-amber-600 font-medium">⏳ Unpaid (pending credit)</span>}
              </p>
              {selected.last_paid_date && <p className="text-xs text-muted-foreground">Last paid: {new Date(selected.last_paid_date).toLocaleDateString()}</p>}
            </div>
            {selected.salary_status !== "paid" ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-sm text-emerald-800">
                <p className="font-medium mb-1">Mark as Paid?</p>
                <p className="text-xs">Creates a <strong>Labor expense of PKR {Number(selected.monthly_salary || 0).toLocaleString()}</strong> and marks salary as paid.</p>
              </div>
            ) : (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm text-amber-800">
                <p className="font-medium mb-1">Mark as Unpaid?</p>
                <p className="text-xs">Reverts salary to unpaid / pending credit status.</p>
              </div>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setSalaryOpen(false)}>Cancel</Button>
              {selected.salary_status !== "paid"
                ? <Button onClick={markPaid} className="bg-emerald-600 hover:bg-emerald-700"><CheckCircle className="w-4 h-4 mr-1" />Mark Paid & Add Expense</Button>
                : <Button variant="destructive" onClick={markUnpaid}>Mark as Unpaid</Button>}
            </div>
          </div>
        )}
      </FormModal>
    </div>
  );
}