import { Outlet, Link, useLocation } from "react-router-dom";
import Dashboard from "../pages/Dashboard";
import Flocks from "../pages/Flocks";
import Sales from "../pages/Sales";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import {
  LayoutDashboard, Building2, Home, Bird, BookOpen, Syringe,
  Package, ShoppingCart, DollarSign, BarChart3,
  Menu, X, Bell, User, LogOut, Users, MoreHorizontal, ChevronRight, BookUser, HardHat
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
  { label: "Suppliers", icon: BookUser, path: "/suppliers" },
  { label: "Buyers", icon: BookUser, path: "/buyers" },
  { label: "HR (Employees)", icon: HardHat, path: "/hr" },
];

const moreNavItems = [
  { label: "Farms", icon: Building2, path: "/farms" },
  { label: "Flocks", icon: Bird, path: "/flocks" },
  { label: "Sales", icon: ShoppingCart, path: "/sales" },
  { label: "Houses", icon: Home, path: "/houses" },
  { label: "Daily Logs", icon: BookOpen, path: "/daily-logs" },
  { label: "Vaccinations", icon: Syringe, path: "/vaccinations" },
  { label: "Med Inventory", icon: Package, path: "/med-inventory" },
  { label: "Feed Inventory", icon: Package, path: "/feed-inventory" },
  { label: "Expenses", icon: DollarSign, path: "/expenses" },
  { label: "Reports", icon: BarChart3, path: "/reports" },
  { label: "Staff", icon: Users, path: "/staff" },
  { label: "Suppliers", icon: BookUser, path: "/suppliers" },
  { label: "Buyers", icon: BookUser, path: "/buyers" },
  { label: "HR (Employees)", icon: HardHat, path: "/hr" },
  { label: "Profile", icon: User, path: "/profile" },
];

export default function Layout() {
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
  const [sidebarOpen, setSidebarOpen] = useState(!isMobile);
  const [moreOpen, setMoreOpen] = useState(false);
  const location = useLocation();
  const { currentUser } = useAuth();

  return (
    <div className="flex h-screen bg-background font-inter overflow-hidden">
      {/* Sidebar - desktop only */}
      <aside className={`${sidebarOpen ? "w-60" : "w-16"} bg-sidebar flex-shrink-0 flex-col transition-all duration-300 ease-in-out`} style={{ display: window.innerWidth < 768 ? 'none' : 'flex' }}>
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
        <header className="border-b border-border bg-card flex items-center justify-between px-4 flex-shrink-0" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 0.875rem)', paddingBottom: '0.875rem' }}>
          {window.innerWidth < 768 ? (
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center">
                <Bird className="w-4 h-4 text-white" />
              </div>
              <span className="font-semibold text-sm text-foreground">PoultryPro</span>
            </div>
          ) : (
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="w-8 h-8 rounded-lg hover:bg-muted flex items-center justify-center transition-colors"
            >
              {sidebarOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          )}
          <div className="flex items-center gap-2">
            <button className="w-8 h-8 rounded-lg hover:bg-muted flex items-center justify-center transition-colors relative">
              <Bell className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto pb-16 md:pb-0">
          {/* Always-mounted bottom-tab pages — hidden via CSS when inactive */}
          {[
            { path: "/", Component: Dashboard },
            { path: "/flocks", Component: Flocks },
            { path: "/sales", Component: Sales },
          ].map(({ path, Component }) => (
            <div key={path} style={{ display: location.pathname === path ? "block" : "none" }}>
              <Component />
            </div>
          ))}
          {/* All other routes rendered normally */}
          {!["/", "/flocks", "/sales"].includes(location.pathname) && (
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ x: 20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -20, opacity: 0 }}
                transition={{ duration: 0.18 }}
              >
                <Outlet />
              </motion.div>
            </AnimatePresence>
          )}
        </main>
        <footer className="border-t border-border bg-card px-4 py-2 text-center text-xs text-muted-foreground flex-shrink-0"
          style={{ display: window.innerWidth < 768 ? 'none' : 'block' }}>
          © {new Date().getFullYear()} Ahmad Usman. All rights reserved. &nbsp;|&nbsp; WhatsApp: 0300-6722673
        </footer>

        {/* Mobile Bottom Tab Bar */}
        <nav className="fixed bottom-0 left-0 right-0 bg-card border-t border-border z-50 flex items-center justify-around px-2 h-16"
          style={{ display: window.innerWidth >= 768 ? 'none' : 'flex' }} style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
          {[
            { label: "Dashboard", icon: LayoutDashboard, path: "/" },
            { label: "Flocks", icon: Bird, path: "/flocks" },
            { label: "Sales", icon: ShoppingCart, path: "/sales" },
          ].map(item => {
            const active = location.pathname === item.path;
            return (
              <Link key={item.path} to={item.path} onClick={() => { if (location.pathname === item.path) window.scrollTo({ top: 0, behavior: 'smooth' }); }} className={`flex flex-col items-center gap-0.5 px-4 py-2 rounded-lg transition-colors ${ active ? "text-primary" : "text-muted-foreground" }`}>
                <item.icon className="w-5 h-5" />
                <span className="text-[10px] font-medium">{item.label}</span>
              </Link>
            );
          })}
          <button onClick={() => setMoreOpen(true)} className="flex flex-col items-center gap-0.5 px-4 py-2 rounded-lg text-muted-foreground">
            <MoreHorizontal className="w-5 h-5" />
            <span className="text-[10px] font-medium">More</span>
          </button>
        </nav>

        {/* More Overlay */}
        <AnimatePresence>
          {moreOpen && (
            <motion.div
              className="md:hidden fixed inset-0 z-50 flex flex-col justify-end"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            >
              <div className="absolute inset-0 bg-black/40" onClick={() => setMoreOpen(false)} />
              <motion.div
                className="relative bg-card rounded-t-2xl p-4 pb-8"
                initial={{ y: 300 }} animate={{ y: 0 }} exit={{ y: 300 }} transition={{ type: "spring", damping: 30 }}
              >
                <div className="w-10 h-1 bg-border rounded-full mx-auto mb-4" />
                <p className="text-xs font-semibold text-muted-foreground uppercase mb-3 px-2">More Pages</p>
                <div className="grid grid-cols-2 gap-2">
                  {moreNavItems.map(item => (
                    <Link key={item.path} to={item.path} onClick={() => setMoreOpen(false)}
                      className={`flex items-center gap-3 px-3 py-3 rounded-xl border border-border transition-colors ${ location.pathname === item.path ? "bg-primary/10 border-primary/30 text-primary" : "text-foreground hover:bg-muted" }`}>
                      <item.icon className="w-4 h-4 flex-shrink-0" />
                      <span className="text-sm font-medium">{item.label}</span>
                    </Link>
                  ))}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}