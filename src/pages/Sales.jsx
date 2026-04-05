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
  farm_id: "", flock_id: "", sale_date: new Date().toISOString().split("T")[0],
  sale_type: "birds_by_weight", buyer_name: "", buyer_contact: "",
  quantity: "", unit: "kg", price_per_unit: "", total_amount: "",
  payment_status: "pending", amount_received: "", transport_cost: "", notes: ""
};

export default function Sales() {
  const [sales, setSales] = useState([]);
  const [flocks, setFlocks] = useState([]);
  const [farms, setFarms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);

  const load = () => Promise.all([
    base44.entities.Sale.list("-sale_date"),
    base44.entities.Flock.list(),
    base44.entities.Farm.list(),
  ]).then(([s, fl, f]) => { setSales(s); setFlocks(fl); setFarms(f); setLoading(false); });

  useEffect(() => { load(); }, []);

  const openAdd = () => { setForm(empty); setEditing(null); setModalOpen(true); };
  const openEdit = (row) => { setForm(row); setEditing(row.id); setModalOpen(true); };

  const save = async () => {
    const n = k => form[k] !== "" ? Number(form[k]) : undefined;
    const qty = n("quantity") || 0;
    const ppu = n("price_per_unit") || 0;
    const data = {
      ...form,
      quantity: qty,
      price_per_unit: ppu,
      total_amount: n("total_amount") || qty * ppu,
      amount_received: n("amount_received"),
      transport_cost: n("transport_cost"),
    };
    if (editing) await base44.entities.Sale.update(editing, data);
    else await base44.entities.Sale.create(data);
    setModalOpen(false);
    load();
  };

  const del = async (id) => {
    if (!confirm("Delete this sale?")) return;
    await base44.entities.Sale.delete(id);
    load();
  };

  const set = (k, v) => setForm(p => ({
    ...p, [k]: v,
    ...(["quantity", "price_per_unit"].includes(k) ? {
      total_amount: String(
        (k === "quantity" ? Number(v) : Number(p.quantity)) *
        (k === "price_per_unit" ? Number(v) : Number(p.price_per_unit))
      )
    } : {})
  }));

  const farmName = id => farms.find(f => f.id === id)?.name || "—";
  const flockLabel = id => flocks.find(f => f.id === id)?.batch_number || "—";

  const totalRevenue = sales.reduce((s, x) => s + (x.total_amount || 0), 0);
  const pendingAmount = sales.filter(s => s.payment_status !== "paid").reduce((s, x) => s + ((x.total_amount || 0) - (x.amount_received || 0)), 0);

  const columns = [
    { key: "sale_date", label: "Date" },
    { key: "farm_id", label: "Farm", render: v => farmName(v) },
    { key: "flock_id", label: "Flock", render: v => flockLabel(v) },
    { key: "sale_type", label: "Type", render: v => v?.replace(/_/g, " ") },
    { key: "buyer_name", label: "Buyer" },
    { key: "quantity", label: "Qty", render: (v, row) => `${v} ${row.unit}` },
    { key: "price_per_unit", label: "Unit Price", render: (v, row) => `PKR ${v}/${row.unit}` },
    { key: "total_amount", label: "Total", render: v => `PKR ${(v || 0).toLocaleString()}` },
    { key: "payment_status", label: "Payment", render: v => <StatusBadge status={v} /> },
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
      <PageHeader title="Sales" subtitle="Bird, egg, and manure sales management" actions={<Button size="sm" onClick={openAdd}><Plus className="w-4 h-4 mr-1" />Record Sale</Button>} />

      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-card border border-border rounded-xl p-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wide">Total Revenue</p>
          <p className="text-2xl font-bold text-foreground mt-1">PKR {totalRevenue.toLocaleString()}</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wide">Total Transactions</p>
          <p className="text-2xl font-bold text-foreground mt-1">{sales.length}</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wide">Pending Collection</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">PKR {pendingAmount.toLocaleString()}</p>
        </div>
      </div>

      <DataTable columns={columns} data={sales} searchKey="buyer_name" />

      <FormModal open={modalOpen} onClose={setModalOpen} title={editing ? "Edit Sale" : "Record Sale"}>
        <div className="grid grid-cols-2 gap-4 mt-2">
          <div>
            <Label>Farm *</Label>
            <Select value={form.farm_id} onValueChange={v => set("farm_id", v)}>
              <SelectTrigger className="mt-1"><SelectValue placeholder="Select farm" /></SelectTrigger>
              <SelectContent>{farms.map(f => <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label>Flock *</Label>
            <Select value={form.flock_id} onValueChange={v => set("flock_id", v)}>
              <SelectTrigger className="mt-1"><SelectValue placeholder="Select flock" /></SelectTrigger>
              <SelectContent>{flocks.filter(f => !form.farm_id || f.farm_id === form.farm_id).map(f => <SelectItem key={f.id} value={f.id}>{f.batch_number}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label>Sale Date *</Label>
            <Input type="date" value={form.sale_date} onChange={e => set("sale_date", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Sale Type *</Label>
            <Select value={form.sale_type} onValueChange={v => set("sale_type", v)}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                {["birds_by_weight","birds_by_count","eggs","manure","other"].map(t => (
                  <SelectItem key={t} value={t}>{t.replace(/_/g, " ")}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Buyer Name</Label>
            <Input value={form.buyer_name} onChange={e => set("buyer_name", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Buyer Contact</Label>
            <Input value={form.buyer_contact} onChange={e => set("buyer_contact", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Quantity *</Label>
            <Input type="number" value={form.quantity} onChange={e => set("quantity", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Unit</Label>
            <Select value={form.unit} onValueChange={v => set("unit", v)}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                {["birds","kg","crates","tons"].map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Price Per Unit (PKR) *</Label>
            <Input type="number" value={form.price_per_unit} onChange={e => set("price_per_unit", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Total Amount (PKR)</Label>
            <Input type="number" value={form.total_amount} onChange={e => set("total_amount", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Payment Status</Label>
            <Select value={form.payment_status} onValueChange={v => set("payment_status", v)}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="paid">Paid</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="partial">Partial</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Amount Received (PKR)</Label>
            <Input type="number" value={form.amount_received} onChange={e => set("amount_received", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Transport Cost (PKR)</Label>
            <Input type="number" value={form.transport_cost} onChange={e => set("transport_cost", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Notes</Label>
            <Input value={form.notes} onChange={e => set("notes", e.target.value)} className="mt-1" />
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-6">
          <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
          <Button onClick={save}>{editing ? "Update" : "Record"} Sale</Button>
        </div>
      </FormModal>
    </div>
  );
}