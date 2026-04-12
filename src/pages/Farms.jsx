import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import PageHeader from "../components/PageHeader";
import DataTable from "../components/DataTable";
import StatusBadge from "../components/StatusBadge";
import FormModal from "../components/FormModal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { useFarmAccess } from "../hooks/useFarmAccess";

const empty = { name: "", location: "", address: "", manager_email: "", sub_admin_email: "", total_area_sqft: "", status: "active", notes: "" };

export default function Farms() {
  const [farms, setFarms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const { currentUser } = useAuth();

  const isOwner = ["admin", "user"].includes(currentUser?.role);
  const { assignedFarmId } = useFarmAccess();

  const load = () => base44.entities.Farm.list().then(d => { setFarms(d); setLoading(false); });
  useEffect(() => { load(); }, []);

  const openAdd = () => { setForm(empty); setEditing(null); setModalOpen(true); };
  const openEdit = (row) => { setForm(row); setEditing(row.id); setModalOpen(true); };

  const save = async () => {
    const { sub_admin_email, ...farmFields } = form;
    const data = { ...farmFields, total_area_sqft: farmFields.total_area_sqft ? Number(farmFields.total_area_sqft) : undefined };
    setModalOpen(false);
    if (editing) {
      setFarms(prev => prev.map(f => f.id === editing ? { ...f, ...data } : f));
      await base44.entities.Farm.update(editing, data);
    } else {
      const tmp = { ...data, id: `tmp-${Date.now()}` };
      setFarms(prev => [tmp, ...prev]);
      const created = await base44.entities.Farm.create(data);
      if (sub_admin_email) {
        try {
          await base44.users.inviteUser(sub_admin_email, "user");
          // Try to find and assign the user to this farm
          const users = await base44.entities.User.list();
          const invited = users.find(u => u.email === sub_admin_email);
          if (invited) {
            await base44.entities.User.update(invited.id, { farm_id: created.id, role: "manager" });
          }
        } catch (e) {
          // Invitation may already exist, ignore
        }
      }
    }
    load();
  };

  const del = async (id) => {
    if (!confirm("Delete this farm?")) return;
    setFarms(prev => prev.filter(f => f.id !== id));
    await base44.entities.Farm.delete(id);
    load();
  };

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const columns = [
    { key: "name", label: "Farm Name" },
    { key: "location", label: "Location" },
    { key: "manager_email", label: "Manager" },
    { key: "total_area_sqft", label: "Area (sqft)", render: v => v ? v.toLocaleString() : "—" },
    { key: "status", label: "Status", render: v => <StatusBadge status={v} /> },
    {
      key: "id", label: "Actions", sortable: false, render: (id, row) => (
        <div className="flex gap-2">
          <button onClick={e => { e.stopPropagation(); openEdit(row); }} className="text-muted-foreground hover:text-foreground"><Pencil className="w-4 h-4" /></button>
          {isOwner && <button onClick={e => { e.stopPropagation(); del(id); }} className="text-muted-foreground hover:text-destructive"><Trash2 className="w-4 h-4" /></button>}
        </div>
      )
    },
  ];

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-7 h-7 border-4 border-border border-t-primary rounded-full animate-spin" /></div>;

  return (
    <div className="p-6">
      <PageHeader
        title="Farms"
        subtitle={`${farms.length} farm(s) under management`}
        actions={<Button size="sm" onClick={openAdd}><Plus className="w-4 h-4 mr-1" />Add Farm</Button>}
      />
      <DataTable columns={columns} data={assignedFarmId ? farms.filter(f => f.id === assignedFarmId) : farms} searchKey="name" />

      <FormModal open={modalOpen} onClose={setModalOpen} title={editing ? "Edit Farm" : "Add Farm"}>
        <div className="grid grid-cols-2 gap-4 mt-2">
          <div className="col-span-2">
            <Label>Farm Name *</Label>
            <Input value={form.name} onChange={e => set("name", e.target.value)} className="mt-1" placeholder="e.g. Green Valley Farm" />
          </div>
          <div>
            <Label>Location *</Label>
            <Input value={form.location} onChange={e => set("location", e.target.value)} className="mt-1" placeholder="City / Region" />
          </div>
          <div>
            <Label>Total Area (sqft)</Label>
            <Input type="number" value={form.total_area_sqft} onChange={e => set("total_area_sqft", e.target.value)} className="mt-1" />
          </div>
          <div className="col-span-2">
            <Label>Full Address</Label>
            <Input value={form.address} onChange={e => set("address", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Manager Email</Label>
            <Input type="email" value={form.manager_email} onChange={e => set("manager_email", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Sub-Admin Email <span className="text-muted-foreground text-xs">(invite as Manager)</span></Label>
            <Input type="email" value={form.sub_admin_email} onChange={e => set("sub_admin_email", e.target.value)} className="mt-1" placeholder="Enter email to invite" />
          </div>
          <div>
            <Label>Status</Label>
            <Select value={form.status} onValueChange={v => set("status", v)}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="col-span-2">
            <Label>Notes</Label>
            <Input value={form.notes} onChange={e => set("notes", e.target.value)} className="mt-1" />
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-6">
          <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
          <Button onClick={save}>{editing ? "Update" : "Create"} Farm</Button>
        </div>
      </FormModal>
    </div>
  );
}