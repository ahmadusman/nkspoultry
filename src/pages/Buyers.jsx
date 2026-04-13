import { useEffect, useState, useCallback } from "react";
import { base44 } from "@/api/base44Client";
import PageHeader from "../components/PageHeader";
import FormModal from "../components/FormModal";
import MobileSelect from "../components/MobileSelect";
import StatusBadge from "../components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Pencil, Trash2, Phone, Mail, ShieldCheck, AlertTriangle, XCircle } from "lucide-react";

const empty = {
  contact_type: "buyer", name: "", company: "", phone: "", email: "",
  address: "", city: "", category: "", avg_payment_days: "", status: "active", notes: ""
};

const CATEGORIES = ["birds", "eggs", "other"];

function getCredibility(days) {
  const d = Number(days);
  if (isNaN(d) || days === "" || days === null || days === undefined) return null;
  if (d <= 0) return { label: "Upfront", color: "bg-emerald-50 text-emerald-700 border-emerald-300", icon: ShieldCheck, order: 0 };
  if (d <= 7) return { label: "Reliable", color: "bg-emerald-50 text-emerald-700 border-emerald-300", icon: ShieldCheck, order: 1 };
  if (d <= 30) return { label: "Amber List", color: "bg-amber-50 text-amber-700 border-amber-300", icon: AlertTriangle, order: 2 };
  return { label: "Red List", color: "bg-red-50 text-red-700 border-red-300", icon: XCircle, order: 3 };
}

function CredibilityBadge({ days }) {
  const c = getCredibility(days);
  if (!c) return <span className="text-muted-foreground text-xs">—</span>;
  const Icon = c.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium border ${c.color}`}>
      <Icon className="w-3 h-3" />{c.label}
    </span>
  );
}

export default function Buyers() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);

  const load = useCallback(() =>
    base44.entities.Contact.filter({ contact_type: "buyer" }, "-created_date")
      .then(d => { setItems(d); setLoading(false); }), []);

  useEffect(() => { load(); }, [load]);

  const openAdd = () => { setForm(empty); setEditing(null); setModalOpen(true); };
  const openEdit = (row) => { setForm({ ...row, avg_payment_days: row.avg_payment_days ?? "" }); setEditing(row.id); setModalOpen(true); };

  const save = async () => {
    const data = { ...form, avg_payment_days: form.avg_payment_days !== "" ? Number(form.avg_payment_days) : null };
    setModalOpen(false);
    if (editing) {
      setItems(prev => prev.map(c => c.id === editing ? { ...c, ...data } : c));
      await base44.entities.Contact.update(editing, data);
    } else {
      const tmp = { ...data, id: `tmp-${Date.now()}` };
      setItems(prev => [tmp, ...prev]);
      await base44.entities.Contact.create(data);
    }
    load();
  };

  const del = async (id) => {
    if (!confirm("Delete this buyer?")) return;
    setItems(prev => prev.filter(c => c.id !== id));
    await base44.entities.Contact.delete(id);
  };

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  // Sort: upfront first, then by payment days ascending, unranked last
  const sorted = [...items].sort((a, b) => {
    const ca = getCredibility(a.avg_payment_days);
    const cb = getCredibility(b.avg_payment_days);
    const oa = ca ? ca.order : 99;
    const ob = cb ? cb.order : 99;
    return oa - ob;
  });

  // Summary counts
  const upfront = items.filter(i => getCredibility(i.avg_payment_days)?.order <= 1).length;
  const amber = items.filter(i => getCredibility(i.avg_payment_days)?.label === "Amber List").length;
  const red = items.filter(i => getCredibility(i.avg_payment_days)?.label === "Red List").length;

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-7 h-7 border-4 border-border border-t-primary rounded-full animate-spin" /></div>;

  return (
    <div className="p-6">
      <PageHeader
        title="Buyers"
        subtitle={`${items.length} buyer(s)`}
        actions={<Button size="sm" onClick={openAdd}><Plus className="w-4 h-4 mr-1" />Add Buyer</Button>}
      />

      {/* Credibility summary */}
      <div className="flex flex-wrap gap-3 mb-5">
        <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span className="text-sm font-medium text-emerald-700">{upfront} Reliable / Upfront</span>
        </div>
        <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2">
          <AlertTriangle className="w-4 h-4 text-amber-600" />
          <span className="text-sm font-medium text-amber-700">{amber} Amber List (7-30 days)</span>
        </div>
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-2">
          <XCircle className="w-4 h-4 text-red-600" />
          <span className="text-sm font-medium text-red-700">{red} Red List (30+ days)</span>
        </div>
      </div>

      {/* Custom table instead of DataTable to support row coloring */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                {["Credibility", "Name", "Company", "Category", "Contact", "City", "Avg Pay Delay", "Status", "Actions"].map(h => (
                  <th key={h} className="px-4 py-3 text-left font-semibold text-muted-foreground text-xs uppercase tracking-wide whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.length === 0 ? (
                <tr><td colSpan={9} className="px-4 py-12 text-center text-muted-foreground">No buyers yet</td></tr>
              ) : sorted.map((row, i) => {
                const c = getCredibility(row.avg_payment_days);
                const rowBg = c?.label === "Red List" ? "bg-red-50/40" : c?.label === "Amber List" ? "bg-amber-50/40" : "";
                return (
                  <tr key={row.id || i} className={`border-b border-border last:border-0 ${rowBg}`}>
                    <td className="px-4 py-3"><CredibilityBadge days={row.avg_payment_days} /></td>
                    <td className="px-4 py-3 font-medium">{row.name}</td>
                    <td className="px-4 py-3 text-muted-foreground">{row.company || "—"}</td>
                    <td className="px-4 py-3 capitalize">{row.category || "—"}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-0.5">
                        {row.phone && <a href={`tel:${row.phone}`} className="flex items-center gap-1 text-xs text-primary hover:underline"><Phone className="w-3 h-3" />{row.phone}</a>}
                        {row.email && <a href={`mailto:${row.email}`} className="flex items-center gap-1 text-xs text-muted-foreground hover:underline"><Mail className="w-3 h-3" />{row.email}</a>}
                      </div>
                    </td>
                    <td className="px-4 py-3">{row.city || "—"}</td>
                    <td className="px-4 py-3">{row.avg_payment_days != null && row.avg_payment_days !== "" ? `${row.avg_payment_days} days` : "—"}</td>
                    <td className="px-4 py-3"><StatusBadge status={row.status} /></td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button onClick={() => openEdit(row)} className="text-muted-foreground hover:text-foreground"><Pencil className="w-4 h-4" /></button>
                        <button onClick={() => del(row.id)} className="text-muted-foreground hover:text-destructive"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <FormModal open={modalOpen} onClose={setModalOpen} title={editing ? "Edit Buyer" : "Add Buyer"}>
        <div className="grid grid-cols-2 gap-4 mt-2">
          <div>
            <Label>Category</Label>
            <MobileSelect className="mt-1" value={form.category} onValueChange={v => set("category", v)} placeholder="Select category"
              options={CATEGORIES.map(c => ({ value: c, label: c.charAt(0).toUpperCase() + c.slice(1) }))} />
          </div>
          <div>
            <Label>Status</Label>
            <MobileSelect className="mt-1" value={form.status} onValueChange={v => set("status", v)} placeholder="Status"
              options={[{ value: "active", label: "Active" }, { value: "inactive", label: "Inactive" }]} />
          </div>
          <div className="col-span-2">
            <Label>Full Name *</Label>
            <Input value={form.name} onChange={e => set("name", e.target.value)} className="mt-1" placeholder="Contact person name" />
          </div>
          <div className="col-span-2">
            <Label>Company / Business Name</Label>
            <Input value={form.company} onChange={e => set("company", e.target.value)} className="mt-1" placeholder="e.g. City Poultry Traders" />
          </div>
          <div>
            <Label>Phone</Label>
            <Input value={form.phone} onChange={e => set("phone", e.target.value)} className="mt-1" placeholder="e.g. 0300-1234567" />
          </div>
          <div>
            <Label>Email</Label>
            <Input type="email" value={form.email} onChange={e => set("email", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>City</Label>
            <Input value={form.city} onChange={e => set("city", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Avg Payment Delay (days)</Label>
            <Input type="number" min="0" value={form.avg_payment_days} onChange={e => set("avg_payment_days", e.target.value)} className="mt-1" placeholder="0 = upfront" />
            {form.avg_payment_days !== "" && (
              <p className="text-xs mt-1 text-muted-foreground">
                {getCredibility(form.avg_payment_days) ? `→ ${getCredibility(form.avg_payment_days).label}` : ""}
              </p>
            )}
          </div>
          <div className="col-span-2">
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
          <Button onClick={save}>{editing ? "Update" : "Add"} Buyer</Button>
        </div>
      </FormModal>
    </div>
  );
}