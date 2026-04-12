import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import PageHeader from "../components/PageHeader";
import DataTable from "../components/DataTable";
import FormModal from "../components/FormModal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Pencil, Trash2, AlertTriangle } from "lucide-react";
import { useFarmAccess } from "../hooks/useFarmAccess";

const empty = {
  farm_id: "", feed_type: "starter", product_name: "", quantity_kg: "",
  quantity_bags: "", bag_weight_kg: 50, reorder_level_kg: "",
  cost_per_kg: "", supplier: "", received_date: "", batch_number: "", notes: ""
};

export default function FeedInventory() {
  const [items, setItems] = useState([]);
  const [farms, setFarms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);

  const load = () => Promise.all([
    base44.entities.FeedInventory.list(),
    base44.entities.Farm.list(),
  ]).then(([i, f]) => { setItems(i); setFarms(f); setLoading(false); });

  const { assignedFarmId } = useFarmAccess();
  useEffect(() => { load(); }, []);

  const openAdd = () => { setForm(empty); setEditing(null); setModalOpen(true); };
  const openEdit = (row) => { setForm(row); setEditing(row.id); setModalOpen(true); };

  const save = async () => {
    const n = k => form[k] !== "" ? Number(form[k]) : undefined;
    const bagWt = n("bag_weight_kg") || 50;
    const bags = n("quantity_bags");
    const kgFromBags = bags ? bags * bagWt : undefined;
    const data = {
      ...form,
      quantity_kg: n("quantity_kg") || kgFromBags,
      quantity_bags: bags,
      bag_weight_kg: bagWt,
      reorder_level_kg: n("reorder_level_kg"),
      cost_per_kg: n("cost_per_kg"),
    };
    if (editing) await base44.entities.FeedInventory.update(editing, data);
    else await base44.entities.FeedInventory.create(data);
    setModalOpen(false);
    load();
  };

  const del = async (id) => {
    if (!confirm("Delete this entry?")) return;
    await base44.entities.FeedInventory.delete(id);
    load();
  };

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const farmName = id => farms.find(f => f.id === id)?.name || "—";
  const isLow = item => item.reorder_level_kg && item.quantity_kg <= item.reorder_level_kg;

  const columns = [
    { key: "product_name", label: "Product" },
    { key: "farm_id", label: "Farm", render: v => farmName(v) },
    { key: "feed_type", label: "Type", render: v => <span className="capitalize">{v?.replace(/_/g, " ")}</span> },
    { key: "quantity_kg", label: "Stock (kg)", render: (v, row) => (
      <span className={isLow(row) ? "text-red-600 font-semibold" : ""}>{v?.toLocaleString() || "—"}</span>
    )},
    { key: "quantity_bags", label: "Bags", render: v => v ?? "—" },
    { key: "reorder_level_kg", label: "Reorder (kg)", render: v => v?.toLocaleString() || "—" },
    { key: "cost_per_kg", label: "$/kg", render: v => v ? `$${v}` : "—" },
    { key: "supplier", label: "Supplier", render: v => v || "—" },
    { key: "received_date", label: "Received", render: v => v || "—" },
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

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-7 h-7 border-4 border-border border-t-primary rounded-full animate-spin" /></div>;

  return (
    <div className="p-6">
      <PageHeader title="Feed Inventory" subtitle="Track feed stock, consumption and reorder levels" actions={<Button size="sm" onClick={openAdd}><Plus className="w-4 h-4 mr-1" />Add Feed</Button>} />

      {lowItems.length > 0 && (
        <div className="mb-4 flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
          <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
          <p className="text-sm text-amber-700"><span className="font-semibold">{lowItems.length} feed type(s)</span> below reorder level: {lowItems.map(i => i.product_name).join(", ")}</p>
        </div>
      )}

      <DataTable columns={columns} data={assignedFarmId ? items.filter(i => i.farm_id === assignedFarmId) : items} searchKey="product_name" />

      <FormModal open={modalOpen} onClose={setModalOpen} title={editing ? "Edit Feed Entry" : "Add Feed Entry"}>
        <div className="grid grid-cols-2 gap-4 mt-2">
          <div>
            <Label>Farm *</Label>
            <Select value={form.farm_id} onValueChange={v => set("farm_id", v)}>
              <SelectTrigger className="mt-1"><SelectValue placeholder="Select farm" /></SelectTrigger>
              <SelectContent>{farms.map(f => <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label>Feed Type *</Label>
            <Select value={form.feed_type} onValueChange={v => set("feed_type", v)}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                {["starter","grower","finisher","layer_mash","pre_starter","custom"].map(t => (
                  <SelectItem key={t} value={t} className="capitalize">{t.replace(/_/g, " ")}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Product / Brand Name *</Label>
            <Input value={form.product_name} onChange={e => set("product_name", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Quantity (kg)</Label>
            <Input type="number" value={form.quantity_kg} onChange={e => set("quantity_kg", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Quantity (bags)</Label>
            <Input type="number" value={form.quantity_bags} onChange={e => set("quantity_bags", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Bag Weight (kg)</Label>
            <Input type="number" value={form.bag_weight_kg} onChange={e => set("bag_weight_kg", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Reorder Level (kg)</Label>
            <Input type="number" value={form.reorder_level_kg} onChange={e => set("reorder_level_kg", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Cost Per Kg ($)</Label>
            <Input type="number" value={form.cost_per_kg} onChange={e => set("cost_per_kg", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Supplier</Label>
            <Input value={form.supplier} onChange={e => set("supplier", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Received Date</Label>
            <Input type="date" value={form.received_date} onChange={e => set("received_date", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Batch Number</Label>
            <Input value={form.batch_number} onChange={e => set("batch_number", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Notes</Label>
            <Input value={form.notes} onChange={e => set("notes", e.target.value)} className="mt-1" />
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-6">
          <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
          <Button onClick={save}>{editing ? "Update" : "Add"} Feed</Button>
        </div>
      </FormModal>
    </div>
  );
}