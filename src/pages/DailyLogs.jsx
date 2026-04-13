import { useEffect, useState, useCallback } from "react";
import usePullToRefresh from "../hooks/usePullToRefresh";
import { base44 } from "@/api/base44Client";
import MobileSelect from "../components/MobileSelect";
import PageHeader from "../components/PageHeader";
import DataTable from "../components/DataTable";
import FormModal from "../components/FormModal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Pencil, Trash2, Camera, MessageCircle, X } from "lucide-react";
import { useFarmAccess } from "../hooks/useFarmAccess";

const empty = {
  flock_id: "", farm_id: "", house_id: "", log_date: new Date().toISOString().split("T")[0],
  day_age: "", mortality_count: 0, culled_count: 0, feed_consumed_kg: "", water_consumed_liters: "",
  avg_weight_g: "", temperature_min: "", temperature_max: "", humidity_percent: "", eggs_collected: "",
  mortality_photo_url: "", notes: ""
};

export default function DailyLogs() {
  const [logs, setLogs] = useState([]);
  const [flocks, setFlocks] = useState([]);
  const [farms, setFarms] = useState([]);
  const [houses, setHouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [savedLog, setSavedLog] = useState(null);

  const load = useCallback(() => Promise.all([
    base44.entities.DailyLog.list("-log_date", 100),
    base44.entities.Flock.filter({ status: "active" }),
    base44.entities.Farm.list(),
    base44.entities.House.list(),
  ]).then(([l, fl, f, h]) => { setLogs(l); setFlocks(fl); setFarms(f); setHouses(h); setLoading(false); }), []);

  const { assignedFarmId } = useFarmAccess();
  const pulling = usePullToRefresh(load);
  useEffect(() => { load(); }, [load]);

  const openAdd = () => { setForm(empty); setEditing(null); setModalOpen(true); };
  const openEdit = (row) => { setForm(row); setEditing(row.id); setModalOpen(true); };

  const save = async () => {
    const flock = flocks.find(f => f.id === form.flock_id);
    const n = k => form[k] !== "" ? Number(form[k]) : undefined;
    // Calculate FCR: cumulative feed / (current weight - initial weight) * current count
    const totalFeedConsumed = n("feed_consumed_kg") || 0;
    const avgWeight = n("avg_weight_g") || 0;
    const initWeight = flock?.initial_weight_g || 42;
    const fcr = avgWeight > initWeight && totalFeedConsumed > 0
      ? parseFloat((totalFeedConsumed * 1000 / ((avgWeight - initWeight) * (flock?.current_count || 1))).toFixed(2))
      : undefined;

    const data = {
      ...form,
      day_age: n("day_age"),
      mortality_count: n("mortality_count") || 0,
      culled_count: n("culled_count") || 0,
      feed_consumed_kg: n("feed_consumed_kg"),
      water_consumed_liters: n("water_consumed_liters"),
      avg_weight_g: n("avg_weight_g"),
      temperature_min: n("temperature_min"),
      temperature_max: n("temperature_max"),
      humidity_percent: n("humidity_percent"),
      eggs_collected: n("eggs_collected"),
      fcr,
    };
    setModalOpen(false);
    if (editing) {
      setLogs(prev => prev.map(l => l.id === editing ? { ...l, ...data } : l));
      await base44.entities.DailyLog.update(editing, data);
    } else {
      const tmp = { ...data, id: `tmp-${Date.now()}` };
      setLogs(prev => [tmp, ...prev]);
      await base44.entities.DailyLog.create(data);
    }
    setSavedLog({ ...data, flockLabel: flockLabel(data.flock_id), farmName: farmName(data.farm_id) });
    load();
  };

  const uploadMortalityPhoto = async (file) => {
    if (!file) return;
    setPhotoUploading(true);
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    set("mortality_photo_url", file_url);
    setPhotoUploading(false);
  };

  const buildWhatsAppText = (log) => {
    const lines = [
      `🐔 *Daily Farm Report*`,
      `📅 Date: ${log.log_date}`,
      `🏠 Farm: ${log.farmName}`,
      `🐣 Flock: ${log.flockLabel}`,
      `📆 Day Age: ${log.day_age ?? "—"}`,
      ``,
      `💀 Mortality: ${log.mortality_count ?? 0}`,
      `✂️ Culled: ${log.culled_count ?? 0}`,
      `🌾 Feed: ${log.feed_consumed_kg ?? "—"} kg`,
      `💧 Water: ${log.water_consumed_liters ?? "—"} L`,
      `⚖️ Avg Weight: ${log.avg_weight_g ?? "—"} g`,
      `🥚 Eggs: ${log.eggs_collected ?? "—"}`,
      `🌡️ Temp: ${log.temperature_min ?? "—"}–${log.temperature_max ?? "—"} °C`,
      `💧 Humidity: ${log.humidity_percent ?? "—"}%`,
      `📊 FCR: ${log.fcr ?? "—"}`,
      log.notes ? `\n📝 Notes: ${log.notes}` : "",
    ];
    return encodeURIComponent(lines.filter(Boolean).join("\n"));
  };

  const del = async (id) => {
    if (!confirm("Delete this log?")) return;
    setLogs(prev => prev.filter(l => l.id !== id));
    await base44.entities.DailyLog.delete(id);
    load();
  };

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const onFlockChange = (flockId) => {
    const flock = flocks.find(f => f.id === flockId);
    if (flock) {
      const dayAge = flock.arrival_date
        ? Math.floor((new Date() - new Date(flock.arrival_date)) / 86400000)
        : "";
      setForm(p => ({ ...p, flock_id: flockId, farm_id: flock.farm_id, house_id: flock.house_id, day_age: dayAge }));
    }
  };

  const flockLabel = id => { const f = flocks.find(x => x.id === id); return f ? `${f.batch_number} (${f.breed})` : "—"; };
  const farmName = id => farms.find(f => f.id === id)?.name || "—";

  const columns = [
    { key: "log_date", label: "Date" },
    { key: "flock_id", label: "Flock", render: v => flockLabel(v) },
    { key: "farm_id", label: "Farm", render: v => farmName(v) },
    { key: "day_age", label: "Age (days)" },
    { key: "mortality_count", label: "Mortality" },
    { key: "feed_consumed_kg", label: "Feed (kg)", render: v => v ?? "—" },
    { key: "water_consumed_liters", label: "Water (L)", render: v => v ?? "—" },
    { key: "fcr", label: "FCR", render: v => v ?? "—" },
    { key: "avg_weight_g", label: "Avg Wt (g)", render: v => v ?? "—" },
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
      {pulling && <div className="flex items-center justify-center py-3"><div className="w-5 h-5 border-2 border-border border-t-primary rounded-full animate-spin" /><span className="ml-2 text-xs text-muted-foreground">Refreshing...</span></div>}
      <PageHeader title="Daily Logs" subtitle="Record daily flock performance" actions={<Button size="sm" onClick={openAdd}><Plus className="w-4 h-4 mr-1" />Add Log</Button>} />
      <DataTable columns={columns} data={assignedFarmId ? logs.filter(l => l.farm_id === assignedFarmId) : logs} searchKey="log_date" />

      <FormModal open={modalOpen} onClose={setModalOpen} title={editing ? "Edit Daily Log" : "Add Daily Log"}>
        <div className="grid grid-cols-2 gap-4 mt-2">
          <div className="col-span-2">
            <Label>Flock *</Label>
            <MobileSelect
              className="mt-1"
              value={form.flock_id}
              onValueChange={onFlockChange}
              placeholder="Select active flock"
              options={(assignedFarmId ? flocks.filter(f => f.farm_id === assignedFarmId) : flocks).map(f => ({ value: f.id, label: `${f.batch_number} - ${f.breed} (${farmName(f.farm_id)})` }))}
            />
          </div>
          <div>
            <Label>Log Date *</Label>
            <Input type="date" value={form.log_date} onChange={e => set("log_date", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Day Age</Label>
            <Input type="number" value={form.day_age} onChange={e => set("day_age", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Mortality Count</Label>
            <Input type="number" value={form.mortality_count} onChange={e => set("mortality_count", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label className="flex items-center gap-1"><Camera className="w-3.5 h-3.5" /> Mortality Photo</Label>
            <div className="mt-1">
              {form.mortality_photo_url ? (
                <div className="relative inline-block">
                  <img src={form.mortality_photo_url} alt="Mortality" className="h-20 w-28 object-cover rounded-lg border border-border" />
                  <button onClick={() => set("mortality_photo_url", "")} className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-destructive text-white rounded-full flex items-center justify-center">
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <label className={`flex items-center gap-2 px-3 py-2 border border-dashed border-border rounded-lg cursor-pointer hover:bg-muted/40 text-sm text-muted-foreground ${photoUploading ? "opacity-50 pointer-events-none" : ""}`}>
                  <Camera className="w-4 h-4" />
                  {photoUploading ? "Uploading..." : "Take / Upload Photo"}
                  <input type="file" accept="image/*" capture="environment" className="hidden" onChange={e => uploadMortalityPhoto(e.target.files[0])} />
                </label>
              )}
            </div>
          </div>
          <div>
            <Label>Culled Count</Label>
            <Input type="number" value={form.culled_count} onChange={e => set("culled_count", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Feed Consumed (kg)</Label>
            <Input type="number" value={form.feed_consumed_kg} onChange={e => set("feed_consumed_kg", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Water Consumed (L)</Label>
            <Input type="number" value={form.water_consumed_liters} onChange={e => set("water_consumed_liters", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Avg Weight (g)</Label>
            <Input type="number" value={form.avg_weight_g} onChange={e => set("avg_weight_g", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Eggs Collected</Label>
            <Input type="number" value={form.eggs_collected} onChange={e => set("eggs_collected", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Min Temp (°C)</Label>
            <Input type="number" value={form.temperature_min} onChange={e => set("temperature_min", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Max Temp (°C)</Label>
            <Input type="number" value={form.temperature_max} onChange={e => set("temperature_max", e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Humidity (%)</Label>
            <Input type="number" value={form.humidity_percent} onChange={e => set("humidity_percent", e.target.value)} className="mt-1" />
          </div>
          <div className="col-span-2">
            <Label>Notes</Label>
            <Input value={form.notes} onChange={e => set("notes", e.target.value)} className="mt-1" />
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-6">
          <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
          <Button onClick={save}>{editing ? "Update" : "Save"} Log</Button>
        </div>
      </FormModal>

      {/* WhatsApp Share Modal */}
      {savedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-card rounded-2xl p-6 max-w-sm w-full shadow-xl">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-full bg-green-500 flex items-center justify-center">
                <MessageCircle className="w-4 h-4 text-white" />
              </div>
              <h3 className="font-semibold">Report Saved!</h3>
            </div>
            <p className="text-sm text-muted-foreground mb-4">Daily log saved successfully. Share the report with the owner via WhatsApp?</p>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setSavedLog(null)}>Skip</Button>
              <a
                href={`https://wa.me/?text=${buildWhatsAppText(savedLog)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1"
                onClick={() => setSavedLog(null)}
              >
                <Button className="w-full bg-green-600 hover:bg-green-700 gap-2">
                  <MessageCircle className="w-4 h-4" /> Send via WhatsApp
                </Button>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}