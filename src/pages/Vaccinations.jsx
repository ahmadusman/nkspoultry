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
import { Plus, Pencil, Trash2, AlertTriangle } from "lucide-react";
import { useFarmAccess } from "../hooks/useFarmAccess";

const empty = {
  flock_id: "", farm_id: "", vaccine_name: "", disease_target: "",
  scheduled_day_age: "", scheduled_date: "", actual_date: "",
  route: "drinking_water", dose_per_bird: "", administered_by: "",
  status: "scheduled", batch_number: "", notes: ""
};

export default function Vaccinations() {
  const [records, setRecords] = useState([]);
  const [flocks, setFlocks] = useState([]);
  const [farms, setFarms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);

  const load = () => Promise.all([
    base44.entities.VaccinationSchedule.list("-scheduled_date"),
    base44.entities.Flock.filter({ status: "active" }),
    base44.entities.Farm.list(),
  ]).then(([r, fl, f]) => { setRecords(r); setFlocks(fl); setFarms(f); setLoading(false); });

  const { assignedFarmId } = useFarmAccess();
  useEffect(() => { load(); }, []);

  const openAdd = () => { setForm(empty); setEditing(null); setModalOpen(true); };
  const openEdit = (row) => { setForm(row); setEditing(row.id); setModalOpen(true); };

  const save = async () => {
    const data = { ...form, scheduled_day_age: Number(form.scheduled_day_age), dose_per_bird: form.dose_per_bird ? Number(form.dose_per_bird) : undefined };
    if (editing) await base44.entities.VaccinationSchedule.update(editing, data);
    else await base44.entities.VaccinationSchedule.create(data);
    setModalOpen(false);
    load();
  };

  const del = async (id) => {
    if (!confirm("Delete this record?")) return;
    await base44.entities.VaccinationSchedule.delete(id);
    load();
  };

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const onFlockChange = (id) => {
    const flock = flocks.find(f => f.id === id);
    setForm(p => ({ ...p, flock_id: id, farm_id: flock?.farm_id || "" }));
  };
  const flockLabel = id => { const f = flocks.find(x => x.id === id); return f ? f.batch_number : "—"; };
  const farmName = id => farms.find(f => f.id === id)?.name || "—";

  const today = new Date().toISOString().split("T")[0];
  const isOverdue = r => r.status === "scheduled" && r.scheduled_date < today;

  const columns = [
    { key: "scheduled_date", label: "Scheduled Date" },
    { key: "flock_id", label: "Flock", render: v => flockLabel(v) },
    { key: "farm_id", label: "Farm", render: v => farmName(v) },
    { key: "vaccine_name", label: "Vaccine" },
    { key: "disease_target", label: "Disease Target" },
    { key: "scheduled_day_age", label: "Day Age" },
    { key: "route", label: "Route", render: v => v?.replace(/_/g, " ") },
    {
      key: "status", label: "Status", render: (v, row) => (
        <div className="flex items-center gap-1.5">
          {isOverdue(row) && <AlertTriangle className="w-3.5 h-3.5 text-red-500" />}
          <StatusBadge status={v} />
        </div>
      )
    },
    { key: "actual_date", label: "Done Date", render: v => v || "—" },
    {
      key: "id", label: "Actions", sortable: false, render: (id, row) => (
        <div className="flex gap-2">
          <button onClick={e => { e.stopPropagation(); openEdit(row); }} className="text-muted-foreground hover:text-foreground"><Pencil className="w-4 h-4" /></button>
          <button onClick={e => { e.stopPropagation(); del(id); }} className="text-muted-foreground hover:text-destructive"><Trash2 className="w-4 h-4" /></button>
        </div>
      )
    },
  ];

  const overdue = records.filter(isOverdue);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-7 h-7 border-4 border-border border-t-primary rounded-full animate-spin" /></div>;

  return (
    <div className="p-6">
      <PageHeader title="Vaccinations" subtitle="Schedule and track vaccination programs" actions={<Button size="sm" onClick={openAdd}><Plus className="w-4 h-4 mr-1" />Add Vaccination</Button>} />

      {overdue.length > 0 && (
        <div className="mb-4 bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-center gap-3">
          <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0" />
          <p className="text-sm text-red-700 font-medium">{overdue.length} overdue vaccination(s) require immediate attention</p>
        </div>
      )}

      <DataTable columns={columns} data={assignedFarmId ? records.filter(r => r.farm_id === assignedFarmId) : records} searchKey="vaccine_name" />

      <FormModal open={modalOpen} onClose={setModalOpen} title={editing ? "Edit Vaccination" : "Schedule Vaccination"}>
        <div className="grid grid-cols-2 gap-4 mt-2">
          <div>
            <Label>Flock *</Label>
            <Select value={form.flock_id} onValueChange={onFlockChange}>
              <SelectTrigger className="mt-1"><SelectValue placeholder="Select flock" /></SelectTrigger>
              <SelectContent>{(assignedFarmId ? flocks.filter(f => f.farm_id === assignedFarmId) : flocks).map(f => <SelectItem key={f.id} value={f.id}>{f.batch_number}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label>Vaccine Name *</Label>
            <Input value={form.vaccine_name} onChange={e => set("vaccine_name", e.target.value)} className="mt-1" placeholder="e.g. Newcastle ND" />
          </div>
          <div>
            <Label>Disease Target</Label>
            <Input value={form.disease_target} onChange={e => set("disease_target", e.target.value)} className="mt-1" placeholder="e.g. Newcastle Disease" />
          </div>
          <div>
            <Label>Scheduled Day Age *</Label>
            <Input type="number" value={form.scheduled_day_age} onChange={e => set("scheduled_day_age", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Scheduled Date *</Label>
            <Input type="date" value={form.scheduled_date} onChange={e => set("scheduled_date", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Route</Label>
            <Select value={form.route} onValueChange={v => set("route", v)}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="drinking_water">Drinking Water</SelectItem>
                <SelectItem value="eye_drop">Eye Drop</SelectItem>
                <SelectItem value="injection">Injection</SelectItem>
                <SelectItem value="spray">Spray</SelectItem>
                <SelectItem value="wing_web">Wing Web</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Dose Per Bird</Label>
            <Input type="number" value={form.dose_per_bird} onChange={e => set("dose_per_bird", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Administered By</Label>
            <Input value={form.administered_by} onChange={e => set("administered_by", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Status</Label>
            <Select value={form.status} onValueChange={v => set("status", v)}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="scheduled">Scheduled</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="missed">Missed</SelectItem>
                <SelectItem value="skipped">Skipped</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Actual Date Done</Label>
            <Input type="date" value={form.actual_date} onChange={e => set("actual_date", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Vaccine Batch No.</Label>
            <Input value={form.batch_number} onChange={e => set("batch_number", e.target.value)} className="mt-1" />
          </div>
          <div className="col-span-2">
            <Label>Notes</Label>
            <Input value={form.notes} onChange={e => set("notes", e.target.value)} className="mt-1" />
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-6">
          <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
          <Button onClick={save}>{editing ? "Update" : "Schedule"}</Button>
        </div>
      </FormModal>
    </div>
  );
}