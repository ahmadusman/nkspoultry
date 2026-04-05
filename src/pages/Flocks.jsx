import { useEffect, useState, useCallback } from "react";
import usePullToRefresh from "../hooks/usePullToRefresh";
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
  farm_id: "", house_id: "", batch_number: "", breed: "", flock_type: "broiler",
  source_hatchery: "", arrival_date: "", initial_count: "", initial_weight_g: "",
  current_count: "", status: "active", target_weight_g: "", expected_sale_date: "",
  purchase_cost: "", notes: ""
};

export default function Flocks() {
  const [flocks, setFlocks] = useState([]);
  const [farms, setFarms] = useState([]);
  const [houses, setHouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);

  const load = useCallback(() => Promise.all([
    base44.entities.Flock.list(),
    base44.entities.Farm.list(),
    base44.entities.House.list(),
  ]).then(([fl, f, h]) => { setFlocks(fl); setFarms(f); setHouses(h); setLoading(false); }), []);

  const pulling = usePullToRefresh(load);

  useEffect(() => { load(); }, [load]);

  const openAdd = () => { setForm(empty); setEditing(null); setModalOpen(true); };
  const openEdit = (row) => { setForm(row); setEditing(row.id); setModalOpen(true); };

  const save = async () => {
    const data = {
      ...form,
      initial_count: Number(form.initial_count),
      current_count: form.current_count ? Number(form.current_count) : Number(form.initial_count),
      initial_weight_g: form.initial_weight_g ? Number(form.initial_weight_g) : undefined,
      target_weight_g: form.target_weight_g ? Number(form.target_weight_g) : undefined,
    };
    const purchaseCost = form.purchase_cost ? Number(form.purchase_cost) : 0;
    const flockData = { ...data };
    delete flockData.purchase_cost;
    setModalOpen(false);
    if (editing) {
      setFlocks(prev => prev.map(f => f.id === editing ? { ...f, ...flockData } : f));
      await base44.entities.Flock.update(editing, flockData);
    } else {
      const tmp = { ...flockData, id: `tmp-${Date.now()}` };
      setFlocks(prev => [tmp, ...prev]);
      const created = await base44.entities.Flock.create(flockData);
      if (purchaseCost > 0) {
        await base44.entities.Expense.create({
          farm_id: flockData.farm_id,
          flock_id: created.id,
          expense_date: flockData.arrival_date || new Date().toISOString().split("T")[0],
          category: "chicks_doc",
          expense_type: "opex",
          description: `Chick purchase cost — Batch ${flockData.batch_number}`,
          amount: purchaseCost,
          currency: "PKR",
        });
      }
    }
    load();
  };

  const del = async (id) => {
    if (!confirm("Delete this flock?")) return;
    setFlocks(prev => prev.filter(f => f.id !== id));
    await base44.entities.Flock.delete(id);
    load();
  };

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const farmName = id => farms.find(f => f.id === id)?.name || "—";
  const houseName = id => houses.find(h => h.id === id)?.name || "—";
  const filteredHouses = houses.filter(h => h.farm_id === form.farm_id);

  const dayAge = (arrival) => {
    if (!arrival) return "—";
    const diff = Math.floor((new Date() - new Date(arrival)) / 86400000);
    return `Day ${diff}`;
  };

  const columns = [
    { key: "batch_number", label: "Batch #" },
    { key: "farm_id", label: "Farm", render: v => farmName(v) },
    { key: "house_id", label: "House", render: v => houseName(v) },
    { key: "breed", label: "Breed" },
    { key: "flock_type", label: "Type", render: v => <span className="capitalize">{v}</span> },
    { key: "arrival_date", label: "Age", render: (v) => dayAge(v) },
    { key: "current_count", label: "Birds", render: v => v?.toLocaleString() },
    { key: "status", label: "Status", render: v => <StatusBadge status={v} /> },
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
      {pulling && (
        <div className="flex items-center justify-center py-3">
          <div className="w-5 h-5 border-2 border-border border-t-primary rounded-full animate-spin" />
          <span className="ml-2 text-xs text-muted-foreground">Refreshing...</span>
        </div>
      )}
      <PageHeader
        title="Flock Management"
        subtitle={`${flocks.filter(f => f.status === "active").length} active flock(s)`}
        actions={<Button size="sm" onClick={openAdd}><Plus className="w-4 h-4 mr-1" />Add Flock</Button>}
      />
      <DataTable columns={columns} data={flocks} searchKey="batch_number" />

      <FormModal open={modalOpen} onClose={setModalOpen} title={editing ? "Edit Flock" : "Register New Flock"}>
        <div className="grid grid-cols-2 gap-4 mt-2">
          <div>
            <Label>Farm *</Label>
            <Select value={form.farm_id} onValueChange={v => set("farm_id", v)}>
              <SelectTrigger className="mt-1"><SelectValue placeholder="Select farm" /></SelectTrigger>
              <SelectContent>{farms.map(f => <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label>House *</Label>
            <Select value={form.house_id} onValueChange={v => set("house_id", v)}>
              <SelectTrigger className="mt-1"><SelectValue placeholder="Select house" /></SelectTrigger>
              <SelectContent>{filteredHouses.map(h => <SelectItem key={h.id} value={h.id}>{h.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label>Batch Number *</Label>
            <Input value={form.batch_number} onChange={e => set("batch_number", e.target.value)} className="mt-1" placeholder="e.g. B2024-001" />
          </div>
          <div>
            <Label>Flock Type *</Label>
            <Select value={form.flock_type} onValueChange={v => set("flock_type", v)}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="broiler">Broiler</SelectItem>
                <SelectItem value="layer">Layer</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Breed *</Label>
            <Input value={form.breed} onChange={e => set("breed", e.target.value)} className="mt-1" placeholder="e.g. Ross 308" />
          </div>
          <div>
            <Label>Source Hatchery</Label>
            <Input value={form.source_hatchery} onChange={e => set("source_hatchery", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Arrival Date *</Label>
            <Input type="date" value={form.arrival_date} onChange={e => set("arrival_date", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Initial Count *</Label>
            <Input type="number" value={form.initial_count} onChange={e => set("initial_count", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Current Count</Label>
            <Input type="number" value={form.current_count} onChange={e => set("current_count", e.target.value)} className="mt-1" placeholder="Leave blank = initial count" />
          </div>
          <div>
            <Label>Initial Avg Weight (g)</Label>
            <Input type="number" value={form.initial_weight_g} onChange={e => set("initial_weight_g", e.target.value)} className="mt-1" placeholder="e.g. 42" />
          </div>
          <div>
            <Label>Target Weight (g)</Label>
            <Input type="number" value={form.target_weight_g} onChange={e => set("target_weight_g", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Expected Sale Date</Label>
            <Input type="date" value={form.expected_sale_date} onChange={e => set("expected_sale_date", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Status</Label>
            <Select value={form.status} onValueChange={v => set("status", v)}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="sold">Sold</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Purchase Cost (PKR)</Label>
            <Input type="number" value={form.purchase_cost} onChange={e => set("purchase_cost", e.target.value)} className="mt-1" placeholder="Total cost of chicks" />
          </div>
          <div className="col-span-2">
            <Label>Notes</Label>
            <Input value={form.notes} onChange={e => set("notes", e.target.value)} className="mt-1" />
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-6">
          <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
          <Button onClick={save}>{editing ? "Update" : "Register"} Flock</Button>
        </div>
      </FormModal>
    </div>
  );
}