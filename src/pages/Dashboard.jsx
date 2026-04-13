import { useEffect, useState, useCallback } from "react";
import usePullToRefresh from "../hooks/usePullToRefresh";
import { base44 } from "@/api/base44Client";
import StatCard from "../components/StatCard";
import { Bird, Building2, AlertTriangle, TrendingUp, DollarSign, Package, Syringe } from "lucide-react";
import MobileSelect from "../components/MobileSelect";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts";
import { Link } from "react-router-dom";

export default function Dashboard() {
  const [farms, setFarms] = useState([]);
  const [flocks, setFlocks] = useState([]);
  const [sales, setSales] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [vaccinations, setVaccinations] = useState([]);
  const [medInventory, setMedInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedFarm, setSelectedFarm] = useState("all");

  const load = useCallback(() => Promise.all([
    base44.entities.Farm.list(),
    base44.entities.Flock.list(),
    base44.entities.Sale.list(),
    base44.entities.Expense.list(),
    base44.entities.VaccinationSchedule.list(),
    base44.entities.MedicalInventory.list(),
  ]).then(([f, fl, s, e, v, mi]) => {
    setFarms(f); setFlocks(fl); setSales(s); setExpenses(e);
    setVaccinations(v); setMedInventory(mi);
    setLoading(false);
  }), []);

  const pulling = usePullToRefresh(load);

  useEffect(() => { load(); }, [load]);

  const filteredFlocks = selectedFarm === "all" ? flocks : flocks.filter(f => f.farm_id === selectedFarm);
  const filteredSales = selectedFarm === "all" ? sales : sales.filter(s => s.farm_id === selectedFarm);
  const filteredExpenses = selectedFarm === "all" ? expenses : expenses.filter(e => e.farm_id === selectedFarm);
  const filteredVaccinations = selectedFarm === "all" ? vaccinations : vaccinations.filter(v => {
    const flock = flocks.find(f => f.id === v.flock_id);
    return flock && flock.farm_id === selectedFarm;
  });
  const filteredMedInventory = selectedFarm === "all" ? medInventory : medInventory.filter(m => m.farm_id === selectedFarm);

  const activeFlocks = filteredFlocks.filter(f => f.status === "active");
  const totalRevenue = filteredSales.reduce((s, x) => s + (x.total_amount || 0), 0);
  const totalExpenses = filteredExpenses.reduce((s, x) => s + (x.amount || 0), 0);
  const profit = totalRevenue - totalExpenses;

  const today = new Date().toISOString().split("T")[0];
  const overdueVaccinations = filteredVaccinations.filter(v => v.status === "scheduled" && v.scheduled_date < today);
  const lowStockMeds = filteredMedInventory.filter(m => m.reorder_level && m.quantity_in_stock <= m.reorder_level);

  const monthlySales = filteredSales.reduce((acc, s) => {
    if (!s.sale_date) return acc;
    const month = s.sale_date.slice(0, 7);
    acc[month] = (acc[month] || 0) + (s.total_amount || 0);
    return acc;
  }, {});
  const salesChart = Object.entries(monthlySales).slice(-6).map(([month, amount]) => ({
    month: month.slice(5) + "/" + month.slice(0, 4),
    amount
  }));

  const totalBirds = activeFlocks.reduce((s, f) => s + (f.current_count || f.initial_count || 0), 0);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-7 h-7 border-4 border-border border-t-primary rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="p-6">
      {pulling && (
        <div className="flex items-center justify-center py-3">
          <div className="w-5 h-5 border-2 border-border border-t-primary rounded-full animate-spin" />
          <span className="ml-2 text-xs text-muted-foreground">Refreshing...</span>
        </div>
      )}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Overview of farm operations</p>
        </div>
        <div className="w-full sm:w-56">
          <MobileSelect
            value={selectedFarm}
            onValueChange={setSelectedFarm}
            placeholder="Select farm"
            options={[
              { value: "all", label: "All Farms" },
              ...farms.map(f => ({ value: f.id, label: f.name }))
            ]}
          />
        </div>
      </div>

      {/* Alerts */}
      {(overdueVaccinations.length > 0 || lowStockMeds.length > 0) && (
        <div className="mb-6 space-y-2">
          {overdueVaccinations.length > 0 && (
            <div className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
              <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0" />
              <p className="text-sm text-red-700">
                <span className="font-semibold">{overdueVaccinations.length} overdue vaccination(s)</span> — immediate action required.
                <Link to="/vaccinations" className="underline ml-2">View</Link>
              </p>
            </div>
          )}
          {lowStockMeds.length > 0 && (
            <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
              <Package className="w-4 h-4 text-amber-600 flex-shrink-0" />
              <p className="text-sm text-amber-700">
                <span className="font-semibold">{lowStockMeds.length} item(s)</span> below reorder level in medical inventory.
                <Link to="/med-inventory" className="underline ml-2">View</Link>
              </p>
            </div>
          )}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard title="Total Farms" value={selectedFarm === "all" ? farms.length : 1} icon={Building2} color="blue" />
        <StatCard title="Active Flocks" value={activeFlocks.length} icon={Bird} color="green" />
        <StatCard title="Live Birds" value={totalBirds.toLocaleString()} icon={Bird} color="primary" />
        <StatCard title="Net Profit" value={`PKR ${profit.toLocaleString()}`} icon={DollarSign} color={profit >= 0 ? "green" : "red"} subtitle={`Revenue: $${totalRevenue.toLocaleString()}`} />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard title="Total Revenue" value={`PKR ${totalRevenue.toLocaleString()}`} icon={TrendingUp} color="green" />
        <StatCard title="Total Expenses" value={`PKR ${totalExpenses.toLocaleString()}`} icon={DollarSign} color="red" />
        <StatCard title="Overdue Vaccines" value={overdueVaccinations.length} icon={Syringe} color={overdueVaccinations.length > 0 ? "red" : "green"} />
        <StatCard title="Low Stock Items" value={lowStockMeds.length} icon={Package} color={lowStockMeds.length > 0 ? "amber" : "green"} />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="font-semibold text-sm text-foreground mb-4">Monthly Sales Revenue</h3>
          {salesChart.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={salesChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => [`PKR ${v.toLocaleString()}`, "Revenue"]} />
                <Bar dataKey="amount" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[220px] flex items-center justify-center text-muted-foreground text-sm">No sales data yet</div>
          )}
        </div>

        {/* Farm summary table */}
        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="font-semibold text-sm text-foreground mb-4">Farm Overview</h3>
          <div className="space-y-3">
            {farms.length === 0 ? (
              <p className="text-muted-foreground text-sm">No farms yet. <Link to="/farms" className="text-primary underline">Add a farm</Link></p>
            ) : (
              farms.map(farm => {
                const farmFlocks = activeFlocks.filter(f => f.farm_id === farm.id);
                const farmBirds = farmFlocks.reduce((s, f) => s + (f.current_count || f.initial_count || 0), 0);
                return (
                  <div key={farm.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                    <div>
                      <p className="text-sm font-medium text-foreground">{farm.name}</p>
                      <p className="text-xs text-muted-foreground">{farm.location}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold">{farmFlocks.length} flocks</p>
                      <p className="text-xs text-muted-foreground">{farmBirds.toLocaleString()} birds</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}