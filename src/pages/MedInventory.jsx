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
import { Plus, Pencil, Trash2, AlertTriangle, ShieldAlert } from "lucide-react";
import { useFarmAccess } from "../hooks/useFarmAccess";

const empty = {
  farm_id: "", product_name: "", category: "vaccine", unit: "doses",
  quantity_in_stock: "", reorder_level: "", expiry_date: "",
  withdrawal_period_days: "", supplier: "", cost_per_unit: "", notes: ""
};

export default function MedInventory() {
  const [items, setItems] = useState([]);
  const [farms, setFarms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);

  const load = () => Promise.all([
    base44.entities.MedicalInventory.list(),
    base44.entities.Farm.list(),
  ]).then(([i, f]) => { setItems(i); setFarms(f); setLoading(false); });

  const { assignedFarmId } = useFarmAccess();
  useEffect(() => { load(); }, []);

  const openAdd = () => { setForm(empty); setEditing(null); setModalOpen(true); };
  const openEdit = (row) => { setForm(row); setEditing(row.id); setModalOpen(true); };

  const save = async () => {
    const n = k => form[k] !== "" ? Number(form[k]) : undefined;
    const data = { ...form, quantity_in_stock: n("quantity_in_stock"), reorder_level: n("reorder_level"), withdrawal_period_days: n("withdrawal_period_days"), cost_per_unit: n("cost_per_unit") };
    if (editing) await base44.entities.MedicalInventory.update(editing, data);
    else await base44.entities.MedicalInventory.create(data);
    setModalOpen(false);
    load();
  };

  const del = async (id) => {
    if (!confirm("Delete this item?")) return;
    await base44.entities.MedicalInventory.delete(id);
    load();
  };

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const farmName = id => farms.find(f => f.id === id)?.name || "—";
  const today = new Date().toISOString().split("T")[0];
  const isLow = item => item.reorder_level && item.quantity_in_stock <= item.reorder_level;
  const isExpiring = item => item.expiry_date && item.expiry_date <= new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0];

  const columns = [
    { key: "product_name", label: "Product" },
    { key: "farm_id", label: "Farm", render: v => farmName(v) },
    { key: "category", label: "Category", render: v => <span className="capitalize">{v?.replace(/_/g, " ")}</span> },
    { key: "quantity_in_stock", label: "In Stock", render: (v, row) => (
      <span className={isLow(row) ? "text-red-600 font-semibold" : ""}>{v} {row.unit}</span>
    )},
    { key: "reorder_level", label: "Reorder At", render: (v, row) => v ? `${v} ${row.unit}` : "—" },
    { key: "withdrawal_period_days", label: "Withdrawal Days", render: v => v ? (
      <div className="flex items-center gap-1"><ShieldAlert className="w-3.5 h-3.5 text-amber-500" />{v}d</div>
    ) : "—" },
    { key: "expiry_date", label: "Expiry", render: (v, row) => (
      <span className={isExpiring(row) ? "text-orange-600 font-medium" : ""}>{v || "—"}</span>
    )},
    { key: "cost_per_unit", label: "Cost/Unit", render: (v, row) => v ? `$${v}/${row.unit}` : "—" },
    {
      key: "id", label: "Actions", sortable: false, render: (id, row) => (
        <div className="flex gap-2">
          <button onClick={e => { e.stopPropagation(); openEdit(row); }} className="text-muted-foreground hover:text-foreground"><Pencil className="w-4 h-4" /></button>
          <button onClick={e => { e.stopPropagation(); del(id); }} className="text-muted-foreground hover:text-destructive"><Trash2 className="w-4 h-4" /></button>
        </div>
      )
    },
  ];

  const lowItems = items.filter(isLow);
  const expiringItems = items.filter(isExpiring);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-7 h-7 border-4 border-border border-t-primary rounded-full animate-spin" /></div>;

  return (
    <div className="p-6">
      <PageHeader title="Medical Inventory" subtitle="Vaccines, antibiotics, vitamins & supplements" actions={<Button size="sm" onClick={openAdd}><Plus className="w-4 h-4 mr-1" />Add Item</Button>} />

      <div className="space-y-2 mb-4">
        {lowItems.length > 0 && (
          <div className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
            <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0" />
            <p className="text-sm text-red-700"><span className="font-semibold">{lowItems.length} item(s)</span> at or below reorder level: {lowItems.map(i => i.product_name).join(", ")}</p>
          </div>
        )}
        {expiringItems.length > 0 && (
          <div className="flex items-center gap-3 bg-orange-50 border border-orange-200 rounded-xl px-4 py-3">
            <AlertTriangle className="w-4 h-4 text-orange-600 flex-shrink-0" />
            <p className="text-sm text-orange-700"><span className="font-semibold">{expiringItems.length} item(s)</span> expiring within 30 days</p>
          </div>
        )}
      </div>

      <DataTable columns={columns} data={assignedFarmId ? items.filter(i => i.farm_id === assignedFarmId) : items} searchKey="product_name" />

      <FormModal open={modalOpen} onClose={setModalOpen} title={editing ? "Edit Item" : "Add Medical Item"}>
        <div className="grid grid-cols-2 gap-4 mt-2">
          <div>
            <Label>Farm *</Label>
            <Select value={form.farm_id} onValueChange={v => set("farm_id", v)}>
              <SelectTrigger className="mt-1"><SelectValue placeholder="Select farm" /></SelectTrigger>
              <SelectContent>{farms.map(f => <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label>Product Name *</Label>
            <Input value={form.product_name} onChange={e => set("product_name", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Category</Label>
            <Select value={form.category} onValueChange={v => set("category", v)}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                {["vaccine","antibiotic","vitamin","supplement","disinfectant","other"].map(c => <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Unit</Label>
            <Select value={form.unit} onValueChange={v => set("unit", v)}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                {["ml","g","kg","doses","vials","tablets"].map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Quantity In Stock *</Label>
            <Input type="number" value={form.quantity_in_stock} onChange={e => set("quantity_in_stock", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Reorder Level</Label>
            <Input type="number" value={form.reorder_level} onChange={e => set("reorder_level", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Expiry Date</Label>
            <Input type="date" value={form.expiry_date} onChange={e => set("expiry_date", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Withdrawal Period (days)</Label>
            <Input type="number" value={form.withdrawal_period_days} onChange={e => set("withdrawal_period_days", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Supplier</Label>
            <Input value={form.supplier} onChange={e => set("supplier", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Cost Per Unit ($)</Label>
            <Input type="number" value={form.cost_per_unit} onChange={e => set("cost_per_unit", e.target.value)} className="mt-1" />
          </div>
          <div className="col-span-2">
            <Label>Notes</Label>
            <Input value={form.notes} onChange={e => set("notes", e.target.value)} className="mt-1" />
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-6">
          <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
          <Button onClick={save}>{editing ? "Update" : "Add"} Item</Button>
        </div>
      </FormModal>
    </div>
  );
}