import { useEffect, useState, useCallback } from "react";
import { base44 } from "@/api/base44Client";
import PageHeader from "../components/PageHeader";
import DataTable from "../components/DataTable";
import StatusBadge from "../components/StatusBadge";
import FormModal from "../components/FormModal";
import MobileSelect from "../components/MobileSelect";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Pencil, Trash2, Phone, Mail } from "lucide-react";

const empty = {
  contact_type: "supplier", name: "", company: "", phone: "", email: "",
  address: "", city: "", category: "", status: "active", notes: ""
};

const CATEGORIES = ["feed", "medicine", "chicks", "equipment", "transport", "other"];

export default function Suppliers() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);

  const load = useCallback(() =>
    base44.entities.Contact.filter({ contact_type: "supplier" }, "-created_date")
      .then(d => { setItems(d); setLoading(false); }), []);

  useEffect(() => { load(); }, [load]);

  const openAdd = () => { setForm(empty); setEditing(null); setModalOpen(true); };
  const openEdit = (row) => { setForm(row); setEditing(row.id); setModalOpen(true); };

  const save = async () => {
    setModalOpen(false);
    if (editing) {
      setItems(prev => prev.map(c => c.id === editing ? { ...c, ...form } : c));
      await base44.entities.Contact.update(editing, form);
    } else {
      const tmp = { ...form, id: `tmp-${Date.now()}` };
      setItems(prev => [tmp, ...prev]);
      await base44.entities.Contact.create(form);
    }
    load();
  };

  const del = async (id) => {
    if (!confirm("Delete this supplier?")) return;
    setItems(prev => prev.filter(c => c.id !== id));
    await base44.entities.Contact.delete(id);
  };

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const columns = [
    { key: "name", label: "Name" },
    { key: "company", label: "Company", render: v => v || "—" },
    { key: "category", label: "Category", render: v => v ? <span className="capitalize">{v.replace(/_/g, " ")}</span> : "—" },
    {
      key: "phone", label: "Contact", render: (v, row) => (
        <div className="flex flex-col gap-0.5">
          {v && <a href={`tel:${v}`} className="flex items-center gap-1 text-xs text-primary hover:underline"><Phone className="w-3 h-3" />{v}</a>}
          {row.email && <a href={`mailto:${row.email}`} className="flex items-center gap-1 text-xs text-muted-foreground hover:underline"><Mail className="w-3 h-3" />{row.email}</a>}
        </div>
      )
    },
    { key: "city", label: "City", render: v => v || "—" },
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
      <PageHeader
        title="Suppliers"
        subtitle={`${items.length} supplier(s)`}
        actions={<Button size="sm" onClick={openAdd}><Plus className="w-4 h-4 mr-1" />Add Supplier</Button>}
      />
      <DataTable columns={columns} data={items} searchKey="name" />

      <FormModal open={modalOpen} onClose={setModalOpen} title={editing ? "Edit Supplier" : "Add Supplier"}>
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
            <Input value={form.company} onChange={e => set("company", e.target.value)} className="mt-1" placeholder="e.g. Al-Noor Feed Mills" />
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
          <Button onClick={save}>{editing ? "Update" : "Add"} Supplier</Button>
        </div>
      </FormModal>
    </div>
  );
}