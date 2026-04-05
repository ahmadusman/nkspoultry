export default function StatusBadge({ status }) {
  const styles = {
    active: "bg-emerald-50 text-emerald-700 border-emerald-200",
    inactive: "bg-gray-100 text-gray-600 border-gray-200",
    empty: "bg-blue-50 text-blue-700 border-blue-200",
    cleaning: "bg-amber-50 text-amber-700 border-amber-200",
    maintenance: "bg-orange-50 text-orange-700 border-orange-200",
    sold: "bg-purple-50 text-purple-700 border-purple-200",
    closed: "bg-gray-100 text-gray-600 border-gray-200",
    scheduled: "bg-blue-50 text-blue-700 border-blue-200",
    completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
    missed: "bg-red-50 text-red-700 border-red-200",
    skipped: "bg-gray-100 text-gray-600 border-gray-200",
    paid: "bg-emerald-50 text-emerald-700 border-emerald-200",
    pending: "bg-amber-50 text-amber-700 border-amber-200",
    partial: "bg-blue-50 text-blue-700 border-blue-200",
    capex: "bg-purple-50 text-purple-700 border-purple-200",
    opex: "bg-cyan-50 text-cyan-700 border-cyan-200",
  };

  const label = status?.replace(/_/g, " ") || "—";
  const cls = styles[status] || "bg-gray-100 text-gray-600 border-gray-200";

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${cls} capitalize`}>
      {label}
    </span>
  );
}