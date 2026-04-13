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
import { Plus, Pencil, Trash2, DollarSign, CheckCircle, MapPin } from "lucide-react";
import MapPicker from "../components/MapPicker";
import { useFarmAccess } from "../hooks/useFarmAccess";

const empty = { name: "", location: "", address: "", latitude: "", longitude: "", manager_email: "", sub_admin_email: "", total_area_sqft: "", ownership_type: "owned", landlord_name: "", landlord_phone: "", monthly_rent: "", rent_period: "monthly", rent_due_day: "1", status: "active", notes: "" };

export default function Farms() {
  const [farms, setFarms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [rentOpen, setRentOpen] = useState(false);
  const [rentFarm, setRentFarm] = useState(null);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const { currentUser } = useAuth();

  const isOwner = ["admin", "user"].includes(currentUser?.role);
  const { assignedFarmId } = useFarmAccess();

  const load = () => base44.entities.Farm.list().then(d => { setFarms(d); setLoading(false); });
  useEffect(() => { load(); }, []);

  const openAdd = () => { setForm(empty); setEditing(null); setModalOpen(true); };
  const openEdit = (row) => { setForm(row); setEditing(row.id); setModalOpen(true); };

  const openRent = (farm) => { setRentFarm(farm); setRentOpen(true); };

  const payRent = async () => {
    const today = new Date().toISOString().split("T")[0];
    await base44.entities.Expense.create({
      farm_id: rentFarm.id,
      expense_date: today,
      category: "rent",
      expense_type: "opex",
      description: `Monthly Rent - ${rentFarm.name}`,
      amount: rentFarm.monthly_rent || 0,
      vendor: rentFarm.landlord_name || "Landlord",
      notes: `Rent payment for ${rentFarm.name} to ${rentFarm.landlord_name || "landlord"}`,
    });
    await base44.entities.Farm.update(rentFarm.id, { rent_status: "paid", last_rent_paid_date: today });
    setRentOpen(false);
    load();
  };

  const markRentUnpaid = async () => {
    await base44.entities.Farm.update(rentFarm.id, { rent_status: "unpaid" });
    setRentOpen(false);
    load();
  };

  const save = async () => {
    const { sub_admin_email, ...farmFields } = form;
    const data = { ...farmFields, total_area_sqft: farmFields.total_area_sqft ? Number(farmFields.total_area_sqft) : undefined, monthly_rent: farmFields.monthly_rent ? Number(farmFields.monthly_rent) : undefined, rent_due_day: farmFields.rent_due_day ? Number(farmFields.rent_due_day) : undefined };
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
    { key: "location", label: "Location", render: (v, row) => (
      <div className="flex flex-col gap-0.5">
        <span>{v || "—"}</span>
        {row.latitude && row.longitude && <span className="text-xs text-muted-foreground flex items-center gap-1"><MapPin className="w-3 h-3" />{parseFloat(row.latitude).toFixed(4)}, {parseFloat(row.longitude).toFixed(4)}</span>}
      </div>
    ) },
    { key: "manager_email", label: "Manager" },
    { key: "total_area_sqft", label: "Area (sqft)", render: v => v ? v.toLocaleString() : "—" },
    {
      key: "ownership_type", label: "Ownership", render: (v, row) => (
        <div className="flex flex-col gap-0.5">
          <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${ v === "rented" ? "bg-amber-50 text-amber-700 border-amber-200" : "bg-blue-50 text-blue-700 border-blue-200" }`}>
            {v === "rented" ? "Rented" : "Owned"}
          </span>
          {v === "rented" && row.monthly_rent && (
            <span className="text-xs text-muted-foreground">PKR {Number(row.monthly_rent).toLocaleString()}/{row.rent_period === "yearly" ? "yr" : "mo"}</span>
          )}
        </div>
      )
    },
    {
      key: "rent_status", label: "Rent", render: (v, row) => {
        if (row.ownership_type !== "rented") return <span className="text-muted-foreground text-xs">—</span>;
        return (
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium border ${ v === "paid" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-red-50 text-red-700 border-red-200" }`}>
            {v === "paid" ? "✓ Paid" : "⏳ Due"}
          </span>
        );
      }
    },
    { key: "status", label: "Status", render: v => <StatusBadge status={v} /> },
    {
      key: "id", label: "Actions", sortable: false, render: (id, row) => (
        <div className="flex gap-2">
          <button onClick={e => { e.stopPropagation(); openEdit(row); }} className="text-muted-foreground hover:text-foreground"><Pencil className="w-4 h-4" /></button>
          {row.ownership_type === "rented" && row.monthly_rent && (
            <button onClick={e => { e.stopPropagation(); openRent(row); }} className="text-muted-foreground hover:text-primary" title="Manage Rent"><DollarSign className="w-4 h-4" /></button>
          )}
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
          <div className="col-span-2">
            <Label>Farm Location on Map</Label>
            <div className="mt-1">
              <MapPicker
                lat={form.latitude}
                lng={form.longitude}
                onChange={(lat, lng) => setForm(p => ({ ...p, latitude: lat, longitude: lng }))}
              />
            </div>
          </div>
          <div className="col-span-2">
            <Label>Ownership Type</Label>
            <Select value={form.ownership_type} onValueChange={v => set("ownership_type", v)}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="owned">Owned</SelectItem>
                <SelectItem value="rented">Rented</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {form.ownership_type === "rented" && (
            <>
              <div className="col-span-2 border-t border-border pt-3">
                <p className="text-xs font-semibold text-muted-foreground uppercase mb-3">Landlord & Rent Details</p>
              </div>
              <div>
                <Label>Landlord Name</Label>
                <Input value={form.landlord_name} onChange={e => set("landlord_name", e.target.value)} className="mt-1" placeholder="e.g. Malik Arshad" />
              </div>
              <div>
                <Label>Landlord Phone</Label>
                <Input value={form.landlord_phone} onChange={e => set("landlord_phone", e.target.value)} className="mt-1" placeholder="e.g. 0300-1234567" />
              </div>
              <div>
                <Label>Rent Period</Label>
                <Select value={form.rent_period || "monthly"} onValueChange={v => set("rent_period", v)}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="yearly">Yearly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Rent Amount (PKR)</Label>
                <Input type="number" min="0" value={form.monthly_rent} onChange={e => set("monthly_rent", e.target.value)} className="mt-1" placeholder="e.g. 50000" />
              </div>
              <div>
                <Label>{form.rent_period === "yearly" ? "Rent Due Month" : "Rent Due Day (of month)"}</Label>
                <Input type="number" min="1" max="31" value={form.rent_due_day} onChange={e => set("rent_due_day", e.target.value)} className="mt-1" placeholder="e.g. 1" />
              </div>
            </>
          )}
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

      {/* Rent Payment Modal */}
      <FormModal open={rentOpen} onClose={setRentOpen} title="Farm Rent Payment">
        {rentFarm && (
          <div className="mt-2 space-y-4">
            <div className="bg-muted/40 rounded-xl p-4 space-y-1">
              <p className="font-semibold">{rentFarm.name}</p>
              <p className="text-sm text-muted-foreground">{rentFarm.location}</p>
              <p className="text-sm">Landlord: <strong>{rentFarm.landlord_name || "—"}</strong> {rentFarm.landlord_phone && `· ${rentFarm.landlord_phone}`}</p>
              <p className="text-sm">Rent: <strong>PKR {Number(rentFarm.monthly_rent || 0).toLocaleString()}</strong> / {rentFarm.rent_period === "yearly" ? "year" : "month"}</p>
              <p className="text-sm">Status: {rentFarm.rent_status === "paid"
                ? <span className="text-emerald-600 font-medium">✓ Paid</span>
                : <span className="text-red-600 font-medium">⏳ Due</span>}
              </p>
              {rentFarm.last_rent_paid_date && <p className="text-xs text-muted-foreground">Last paid: {new Date(rentFarm.last_rent_paid_date).toLocaleDateString()}</p>}
            </div>
            {rentFarm.rent_status !== "paid" ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-sm text-emerald-800">
                <p className="font-medium mb-1">Mark Rent as Paid?</p>
                <p className="text-xs">Creates an <strong>Infrastructure expense of PKR {Number(rentFarm.monthly_rent || 0).toLocaleString()}</strong> ({rentFarm.rent_period === "yearly" ? "yearly" : "monthly"}) and marks rent as paid.</p>
              </div>
            ) : (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm text-amber-800">
                <p className="font-medium mb-1">Mark Rent as Unpaid?</p>
                <p className="text-xs">Reverts rent to due/unpaid status.</p>
              </div>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setRentOpen(false)}>Cancel</Button>
              {rentFarm.rent_status !== "paid"
                ? <Button onClick={payRent} className="bg-emerald-600 hover:bg-emerald-700"><CheckCircle className="w-4 h-4 mr-1" />Pay Rent & Add Expense</Button>
                : <Button variant="destructive" onClick={markRentUnpaid}>Mark as Unpaid</Button>}
            </div>
          </div>
        )}
      </FormModal>
    </div>
  );
}