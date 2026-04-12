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

const empty = { farm_id: "", name: "", house_type: "broiler", capacity: "", area_sqft: "", ventilation_type: "tunnel", status: "empty", notes: "" };

export default function Houses() {
  const [houses, setHouses] = useState([]);
  const [farms, setFarms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const { currentUser } = useAuth();
  const isOwner = ["admin", "user"].includes(currentUser?.role);
  const { assignedFarmId } = useFarmAccess();

  const load = () => Promise.all([
    base44.entities.House.list(),
    base44.entities.Farm.list(),
  ]).then(([h, f]) => { setHouses(h); setFarms(f); setLoading(false); });

  useEffect(() => { load(); }, []);

  const openAdd = () => { setForm(empty); setEditing(null); setModalOpen(true); };
  const openEdit = (row) => { setForm(row); setEditing(row.id); setModalOpen(true); };

  const save = async () => {
    const data = { ...form, capacity: Number(form.capacity), area_sqft: form.area_sqft ? Number(form.area_sqft) : undefined };
    if (editing) await base44.entities.House.update(editing, data);
    else await base44.entities.House.create(data);
    setModalOpen(false);
    load();
  };

  const del = async (id) => {
    if (!confirm("Delete this house?")) return;
    await base44.entities.House.delete(id);
    load();
  };

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const farmName = id => farms.find(f => f.id === id)?.name || "—";

  const columns = [
    { key: "name", label: "House Name" },
    { key: "farm_id", label: "Farm", render: v => farmName(v) },
    { key: "house_type", label: "Type", render: v => <span className="capitalize">{v}</span> },
    { key: "capacity", label: "Capacity", render: v => v?.toLocaleString() },
    { key: "area_sqft", label: "Area (sqft)", render: v => v ? v.toLocaleString() : "—" },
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
        title="Houses"
        subtitle={`${houses.length} poultry house(s)`}
        actions={<Button size="sm" onClick={openAdd}><Plus className="w-4 h-4 mr-1" />Add House</Button>}
      />
      <DataTable columns={columns} data={assignedFarmId ? houses.filter(h => h.farm_id === assignedFarmId) : houses} searchKey="name" />

      <FormModal open={modalOpen} onClose={setModalOpen} title={editing ? "Edit House" : "Add House"}>
        <div className="grid grid-cols-2 gap-4 mt-2">
          <div>
            <Label>Farm *</Label>
            <Select value={form.farm_id} onValueChange={v => set("farm_id", v)}>
              <SelectTrigger className="mt-1"><SelectValue placeholder="Select farm" /></SelectTrigger>
              <SelectContent>
                {farms.map(f => <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>House Name *</Label>
            <Input value={form.name} onChange={e => set("name", e.target.value)} className="mt-1" placeholder="e.g. House A" />
          </div>
          <div>
            <Label>Type *</Label>
            <Select value={form.house_type} onValueChange={v => set("house_type", v)}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="broiler">Broiler</SelectItem>
                <SelectItem value="layer">Layer</SelectItem>
                <SelectItem value="mixed">Mixed</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Capacity (birds) *</Label>
            <Input type="number" value={form.capacity} onChange={e => set("capacity", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Area (sqft)</Label>
            <Input type="number" value={form.area_sqft} onChange={e => set("area_sqft", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Ventilation</Label>
            <Select value={form.ventilation_type} onValueChange={v => set("ventilation_type", v)}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="natural">Natural</SelectItem>
                <SelectItem value="tunnel">Tunnel</SelectItem>
                <SelectItem value="cross">Cross</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Status</Label>
            <Select value={form.status} onValueChange={v => set("status", v)}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="empty">Empty</SelectItem>
                <SelectItem value="cleaning">Cleaning</SelectItem>
                <SelectItem value="maintenance">Maintenance</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Notes</Label>
            <Input value={form.notes} onChange={e => set("notes", e.target.value)} className="mt-1" />
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-6">
          <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
          <Button onClick={save}>{editing ? "Update" : "Create"} House</Button>
        </div>
      </FormModal>
    </div>
  );
}