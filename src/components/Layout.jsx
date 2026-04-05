import { Outlet, Link, useLocation } from "react-router-dom";
import { useState } from "react";
import {
  LayoutDashboard, Building2, Home, Bird, BookOpen, Syringe,
  Package, ShoppingCart, DollarSign, BarChart3,
  Menu, X, Bell, User, LogOut, Users
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";

const navItems = [
  { label: "Dashboard", icon: LayoutDashboard, path: "/" },
  { label: "Farms", icon: Building2, path: "/farms" },
  { label: "Houses", icon: Home, path: "/houses" },
  { label: "Flocks", icon: Bird, path: "/flocks" },
  { label: "Daily Logs", icon: BookOpen, path: "/daily-logs" },
  { label: "Vaccinations", icon: Syringe, path: "/vaccinations" },
  { label: "Med Inventory", icon: Package, path: "/med-inventory" },
  { label: "Feed Inventory", icon: Package, path: "/feed-inventory" },
  { label: "Sales", icon: ShoppingCart, path: "/sales" },
  { label: "Expenses", icon: DollarSign, path: "/expenses" },
  { label: "Reports", icon: BarChart3, path: "/reports" },
  { label: "Staff", icon: Users, path: "/staff" },
];

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const location = useLocation();
  const { currentUser } = useAuth();

  return (
    <div className="flex h-screen bg-background font-inter overflow-hidden">
      {/* Sidebar */}
      <aside className={`${sidebarOpen ? "w-60" : "w-16"} bg-sidebar flex-shrink-0 flex flex-col transition-all duration-300 ease-in-out`}>
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-5 border-b border-sidebar-border">
          <div className="w-8 h-8 rounded-lg bg-sidebar-primary flex items-center justify-center flex-shrink-0">
            <Bird className="w-4 h-4 text-white" />
          </div>
          {sidebarOpen && (
            <div>
              <p className="text-sidebar-foreground font-semibold text-sm leading-tight">PoultryPro</p>
              <p className="text-sidebar-foreground/50 text-xs">Management System</p>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 overflow-y-auto">
          {navItems.map((item) => {
            const active = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-2.5 mx-2 rounded-lg mb-0.5 transition-all duration-150
                  ${active
                    ? "bg-sidebar-primary text-sidebar-primary-foreground"
                    : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                  }`}
              >
                <item.icon className="w-4 h-4 flex-shrink-0" />
                {sidebarOpen && <span className="text-sm font-medium">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* User */}
        <div className="border-t border-sidebar-border p-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-sidebar-primary/20 flex items-center justify-center flex-shrink-0">
              <User className="w-4 h-4 text-sidebar-primary" />
            </div>
            {sidebarOpen && (
              <div className="flex-1 min-w-0">
                <p className="text-sidebar-foreground text-xs font-medium truncate">{currentUser?.full_name || "User"}</p>
                <p className="text-sidebar-foreground/50 text-xs truncate capitalize">{["admin","user"].includes(currentUser?.role) ? "Owner (Admin)" : currentUser?.role || "user"}</p>
              </div>
            )}
            {sidebarOpen && (
              <button onClick={() => base44.auth.logout()} className="text-sidebar-foreground/40 hover:text-sidebar-foreground transition-colors">
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Topbar */}
        <header className="h-14 border-b border-border bg-card flex items-center justify-between px-4 flex-shrink-0">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="w-8 h-8 rounded-lg hover:bg-muted flex items-center justify-center transition-colors"
          >
            {sidebarOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
          <div className="flex items-center gap-2">
            <button className="w-8 h-8 rounded-lg hover:bg-muted flex items-center justify-center transition-colors relative">
              <Bell className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
        <footer className="border-t border-border bg-card px-4 py-2 text-center text-xs text-muted-foreground flex-shrink-0">
          © {new Date().getFullYear()} Ahmad Usman. All rights reserved. &nbsp;|&nbsp; WhatsApp: 0300-6722673
        </footer>
      </div>
    </div>
  );
}