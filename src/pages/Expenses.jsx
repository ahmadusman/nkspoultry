import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import PageHeader from "../components/PageHeader";
import DataTable from "../components/DataTable";
import StatusBadge from "../components/StatusBadge";
import FormModal from "../components/FormModal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Pencil, Trash2 } from "lucide-react";

const empty = {
  farm_id: "", flock_id: "", expense_date: new Date().toISOString().split("T")[0],
  category: "feed", expense_type: "opex", description: "", amount: "",
  currency: "PKR", vendor: "", approved_by: "", notes: ""
};

const CATEGORIES = ["chicks_doc","feed","medicine_vaccine","labor","utilities","transport","equipment","infrastructure","maintenance","other"];

export default function Expenses() {
  const [expenses, setExpenses] = useState([]);
  const [flocks, setFlocks] = useState([]);
  const [farms, setFarms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [filterFarm, setFilterFarm] = useState("all");

  const load = () => Promise.all([
    base44.entities.Expense.list("-expense_date"),
    base44.entities.Flock.list(),
    base44.entities.Farm.list(),
  ]).then(([e, fl, f]) => { setExpenses(e); setFlocks(fl); setFarms(f); setLoading(false); });

  useEffect(() => { load(); }, []);

  const openAdd = () => { setForm(empty); setEditing(null); setModalOpen(true); };
  const openEdit = (row) => { setForm(row); setEditing(row.id); setModalOpen(true); };

  const save = async () => {
    const data = { ...form, amount: Number(form.amount) };
    if (editing) await base44.entities.Expense.update(editing, data);
    else await base44.entities.Expense.create(data);
    setModalOpen(false);
    load();
  };

  const del = async (id) => {
    if (!confirm("Delete this expense?")) return;
    await base44.entities.Expense.delete(id);
    load();
  };

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const farmName = id => farms.find(f => f.id === id)?.name || "—";

  const filtered = filterFarm === "all" ? expenses : expenses.filter(e => e.farm_id === filterFarm);
  const totalCapex = filtered.filter(e => e.expense_type === "capex").reduce((s, e) => s + (e.amount || 0), 0);
  const totalOpex = filtered.filter(e => e.expense_type === "opex").reduce((s, e) => s + (e.amount || 0), 0);
  const total = totalCapex + totalOpex;

  const columns = [
    { key: "expense_date", label: "Date" },
    { key: "farm_id", label: "Farm", render: v => farmName(v) },
    { key: "category", label: "Category", render: v => <span className="capitalize">{v?.replace(/_/g, " ")}</span> },
    { key: "expense_type", label: "Type", render: v => <StatusBadge status={v} /> },
    { key: "description", label: "Description", render: v => v || "—" },
    { key: "vendor", label: "Vendor", render: v => v || "—" },
    { key: "amount", label: "Amount", render: (v, row) => `${row.currency || "PKR"} ${(v || 0).toLocaleString()}` },
    {
      key: "id", label: "Actions", sortable: false, render: (id, row) => (
        <div className="flex gap-2">
          <button onClick={e => { e.stopPropagation(); openEdit(row); }} className="text-muted-foreground hover:text-foreground"><Pencil className="w-4 h-4" /></button>
          <button onClick={e => { e.stopPropagation(); del(id); }} className="text-muted-foreground hover:text-destructive"><Trash2 className="w-4 h-4" /></button>
        </div>
      )
    },
  ];

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-7 h-7 border-4 border-border border-t-primary rounded-full animate-spin" /></div>;

  return (
    <div className="p-6">
      <PageHeader title="Expenses" subtitle="CAPEX and OPEX tracking" actions={<Button size="sm" onClick={openAdd}><Plus className="w-4 h-4 mr-1" />Add Expense</Button>} />

      <div className="flex items-center gap-3 mb-4">
        <Label className="text-sm text-muted-foreground">Filter by farm:</Label>
        <Select value={filterFarm} onValueChange={setFilterFarm}>
          <SelectTrigger className="w-48 h-8"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Farms</SelectItem>
            {farms.map(f => <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-card border border-border rounded-xl p-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wide">Total Expenses</p>
          <p className="text-2xl font-bold text-foreground mt-1">PKR {total.toLocaleString()}</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wide">CAPEX</p>
          <p className="text-2xl font-bold text-purple-600 mt-1">PKR {totalCapex.toLocaleString()}</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wide">OPEX</p>
          <p className="text-2xl font-bold text-cyan-600 mt-1">PKR {totalOpex.toLocaleString()}</p>
        </div>
      </div>

      <DataTable columns={columns} data={filtered} searchKey="description" />

      <FormModal open={modalOpen} onClose={setModalOpen} title={editing ? "Edit Expense" : "Add Expense"}>
        <div className="grid grid-cols-2 gap-4 mt-2">
          <div>
            <Label>Farm *</Label>
            <Select value={form.farm_id} onValueChange={v => set("farm_id", v)}>
              <SelectTrigger className="mt-1"><SelectValue placeholder="Select farm" /></SelectTrigger>
              <SelectContent>{farms.map(f => <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label>Flock (optional)</Label>
            <Select value={form.flock_id} onValueChange={v => set("flock_id", v)}>
              <SelectTrigger className="mt-1"><SelectValue placeholder="Select flock" /></SelectTrigger>
              <SelectContent>
                <SelectItem value={null}>None</SelectItem>
                {flocks.filter(f => !form.farm_id || f.farm_id === form.farm_id).map(f => <SelectItem key={f.id} value={f.id}>{f.batch_number}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Date *</Label>
            <Input type="date" value={form.expense_date} onChange={e => set("expense_date", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Type *</Label>
            <Select value={form.expense_type} onValueChange={v => set("expense_type", v)}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="capex">CAPEX (Capital)</SelectItem>
                <SelectItem value="opex">OPEX (Operating)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Category *</Label>
            <Select value={form.category} onValueChange={v => set("category", v)}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                {CATEGORIES.map(c => <SelectItem key={c} value={c} className="capitalize">{c.replace(/_/g, " ")}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Amount *</Label>
            <Input type="number" value={form.amount} onChange={e => set("amount", e.target.value)} className="mt-1" />
          </div>
          <div className="col-span-2">
            <Label>Description</Label>
            <Input value={form.description} onChange={e => set("description", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Vendor / Supplier</Label>
            <Input value={form.vendor} onChange={e => set("vendor", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Approved By</Label>
            <Input value={form.approved_by} onChange={e => set("approved_by", e.target.value)} className="mt-1" />
          </div>
          <div className="col-span-2">
            <Label>Notes</Label>
            <Input value={form.notes} onChange={e => set("notes", e.target.value)} className="mt-1" />
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-6">
          <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
          <Button onClick={save}>{editing ? "Update" : "Add"} Expense</Button>
        </div>
      </FormModal>
    </div>
  );
}