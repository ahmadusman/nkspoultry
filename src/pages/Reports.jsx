import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import PageHeader from "../components/PageHeader";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, Legend
} from "recharts";
import { TrendingUp, TrendingDown, DollarSign, Bird, Percent } from "lucide-react";
import { useFarmAccess } from "../hooks/useFarmAccess";

const COLORS = ["#2d9e6b", "#3b82f6", "#f59e0b", "#8b5cf6", "#ef4444", "#06b6d4", "#10b981", "#f97316"];

export default function Reports() {
  const [farms, setFarms] = useState([]);
  const [flocks, setFlocks] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [sales, setSales] = useState([]);
  const [dailyLogs, setDailyLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterFarm, setFilterFarm] = useState("all");
  const [filterFlock, setFilterFlock] = useState("all");
  const { assignedFarmId } = useFarmAccess();
  useEffect(() => { if (assignedFarmId) setFilterFarm(assignedFarmId); }, [assignedFarmId]);

  useEffect(() => {
    Promise.all([
      base44.entities.Farm.list(),
      base44.entities.Flock.list(),
      base44.entities.Expense.list(),
      base44.entities.Sale.list(),
      base44.entities.DailyLog.list("-log_date", 200),
    ]).then(([f, fl, e, s, d]) => {
      setFarms(f); setFlocks(fl); setExpenses(e); setSales(s); setDailyLogs(d);
      setLoading(false);
    });
  }, []);

  const farmName = id => farms.find(f => f.id === id)?.name || id;
  const flockLabel = id => { const f = flocks.find(x => x.id === id); return f ? `${f.batch_number}` : id; };

  const filteredExpenses = expenses.filter(e =>
    (filterFarm === "all" || e.farm_id === filterFarm) &&
    (filterFlock === "all" || e.flock_id === filterFlock)
  );
  const filteredSales = sales.filter(s =>
    (filterFarm === "all" || s.farm_id === filterFarm) &&
    (filterFlock === "all" || s.flock_id === filterFlock)
  );
  const filteredLogs = dailyLogs.filter(l =>
    (filterFarm === "all" || l.farm_id === filterFarm) &&
    (filterFlock === "all" || l.flock_id === filterFlock)
  );

  const totalRevenue = filteredSales.reduce((s, x) => s + (x.total_amount || 0), 0);
  const totalExpenses = filteredExpenses.reduce((s, e) => s + (e.amount || 0), 0);
  const netProfit = totalRevenue - totalExpenses;
  const margin = totalRevenue > 0 ? ((netProfit / totalRevenue) * 100).toFixed(1) : 0;

  // Expense by category pie data
  const expByCategory = CATEGORIES.map(cat => ({
    name: cat.replace(/_/g, " "),
    value: filteredExpenses.filter(e => e.category === cat).reduce((s, e) => s + (e.amount || 0), 0)
  })).filter(d => d.value > 0);

  // Monthly P&L
  const monthlyMap = {};
  filteredExpenses.forEach(e => {
    const m = e.expense_date?.slice(0, 7);
    if (!m) return;
    if (!monthlyMap[m]) monthlyMap[m] = { month: m, expenses: 0, revenue: 0 };
    monthlyMap[m].expenses += e.amount || 0;
  });
  filteredSales.forEach(s => {
    const m = s.sale_date?.slice(0, 7);
    if (!m) return;
    if (!monthlyMap[m]) monthlyMap[m] = { month: m, expenses: 0, revenue: 0 };
    monthlyMap[m].revenue += s.total_amount || 0;
  });
  const monthlyData = Object.values(monthlyMap)
    .sort((a, b) => a.month.localeCompare(b.month))
    .map(d => ({ ...d, profit: d.revenue - d.expenses }));

  // FCR trend from daily logs
  const fcrData = filteredLogs
    .filter(l => l.fcr && l.day_age)
    .sort((a, b) => a.day_age - b.day_age)
    .slice(-30)
    .map(l => ({ day: `Day ${l.day_age}`, fcr: l.fcr }));

  // Mortality trend
  const mortalityByDay = filteredLogs
    .filter(l => l.mortality_count !== undefined && l.day_age)
    .sort((a, b) => a.day_age - b.day_age)
    .slice(-30)
    .map(l => ({ day: `Day ${l.day_age}`, mortality: l.mortality_count || 0 }));

  // Farm P&L comparison
  const farmPL = farms.map(farm => {
    const rev = sales.filter(s => s.farm_id === farm.id).reduce((s, x) => s + (x.total_amount || 0), 0);
    const exp = expenses.filter(e => e.farm_id === farm.id).reduce((s, e) => s + (e.amount || 0), 0);
    return { farm: farm.name, revenue: rev, expenses: exp, profit: rev - exp };
  }).filter(d => d.revenue > 0 || d.expenses > 0);

  const filteredFlocks = filterFarm === "all" ? flocks : flocks.filter(f => f.farm_id === filterFarm);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-7 h-7 border-4 border-border border-t-primary rounded-full animate-spin" /></div>;

  return (
    <div className="p-6">
      <PageHeader title="Reports & Analytics" subtitle="Cross-farm P&L, performance metrics and trends" />

      {/* Filters */}
      <div className="flex items-center gap-4 mb-6">
        <div className="flex items-center gap-2">
          <Label className="text-sm text-muted-foreground">Farm:</Label>
          <Select value={filterFarm} onValueChange={v => { setFilterFarm(v); setFilterFlock("all"); }}>
            <SelectTrigger className="w-40 h-8"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Farms</SelectItem>
              {(assignedFarmId ? farms.filter(f => f.id === assignedFarmId) : farms).map(f => <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <Label className="text-sm text-muted-foreground">Flock:</Label>
          <Select value={filterFlock} onValueChange={setFilterFlock}>
            <SelectTrigger className="w-44 h-8"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Flocks</SelectItem>
              {filteredFlocks.map(f => <SelectItem key={f.id} value={f.id}>{f.batch_number}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <KpiCard icon={DollarSign} label="Total Revenue" value={`PKR ${totalRevenue.toLocaleString()}`} color="text-emerald-600" />
        <KpiCard icon={DollarSign} label="Total Expenses" value={`PKR ${totalExpenses.toLocaleString()}`} color="text-red-500" />
        <KpiCard icon={netProfit >= 0 ? TrendingUp : TrendingDown} label="Net Profit" value={`PKR ${netProfit.toLocaleString()}`} color={netProfit >= 0 ? "text-emerald-600" : "text-red-500"} />
        <KpiCard icon={Percent} label="Profit Margin" value={`${margin}%`} color={Number(margin) >= 0 ? "text-emerald-600" : "text-red-500"} />
      </div>

      {/* Monthly P&L */}
      <div className="grid grid-cols-2 gap-6 mb-6">
        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="text-sm font-semibold text-foreground mb-4">Monthly Revenue vs Expenses</h3>
          {monthlyData.length === 0 ? <EmptyChart /> : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={v => `PKR ${Number(v).toLocaleString()}`} />
                <Legend />
                <Bar dataKey="revenue" name="Revenue" fill="#2d9e6b" radius={[3,3,0,0]} />
                <Bar dataKey="expenses" name="Expenses" fill="#ef4444" radius={[3,3,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="text-sm font-semibold text-foreground mb-4">Expense Breakdown by Category</h3>
          {expByCategory.length === 0 ? <EmptyChart /> : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={expByCategory} cx="50%" cy="50%" outerRadius={85} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false} fontSize={10}>
                  {expByCategory.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={v => `PKR ${Number(v).toLocaleString()}`} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Farm P&L Comparison */}
      {farmPL.length > 0 && (
        <div className="bg-card border border-border rounded-xl p-5 mb-6">
          <h3 className="text-sm font-semibold text-foreground mb-4">Farm P&L Comparison</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={farmPL}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="farm" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={v => `PKR ${Number(v).toLocaleString()}`} />
              <Legend />
              <Bar dataKey="revenue" name="Revenue" fill="#2d9e6b" radius={[3,3,0,0]} />
              <Bar dataKey="expenses" name="Expenses" fill="#ef4444" radius={[3,3,0,0]} />
              <Bar dataKey="profit" name="Profit" fill="#3b82f6" radius={[3,3,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* FCR & Mortality */}
      <div className="grid grid-cols-2 gap-6">
        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="text-sm font-semibold text-foreground mb-4">FCR Trend</h3>
          {fcrData.length === 0 ? <EmptyChart /> : (
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={fcrData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="day" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} domain={['auto', 'auto']} />
                <Tooltip />
                <Line type="monotone" dataKey="fcr" stroke="#f59e0b" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="text-sm font-semibold text-foreground mb-4">Daily Mortality</h3>
          {mortalityByDay.length === 0 ? <EmptyChart /> : (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={mortalityByDay}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="day" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="mortality" name="Mortality" fill="#ef4444" radius={[3,3,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}

const CATEGORIES = ["chicks_doc","feed","medicine_vaccine","labor","utilities","transport","equipment","infrastructure","maintenance","other"];

function KpiCard({ icon: Icon, label, value, color }) {
  return (
    <div className="bg-card border border-border rounded-xl p-4">
      <div className="flex items-center gap-2 mb-2">
        <Icon className={`w-4 h-4 ${color}`} />
        <p className="text-xs text-muted-foreground uppercase tracking-wide">{label}</p>
      </div>
      <p className={`text-2xl font-bold ${color}`}>{value}</p>
    </div>
  );
}

function EmptyChart() {
  return <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">No data available</div>;
}