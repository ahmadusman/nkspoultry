import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Farms from './pages/Farms';
import Houses from './pages/Houses';
import Flocks from './pages/Flocks';
import DailyLogs from './pages/DailyLogs';
import Vaccinations from './pages/Vaccinations';
import MedInventory from './pages/MedInventory';
import FeedInventory from './pages/FeedInventory';
import Sales from './pages/Sales';
import Expenses from './pages/Expenses';
import Reports from './pages/Reports';
import Staff from './pages/Staff';
import ThemeProvider from './components/ThemeProvider';
import ProfileSettings from './pages/ProfileSettings';
import Suppliers from './pages/Suppliers';
import HR from './pages/HR';
import Buyers from './pages/Buyers';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      navigateToLogin();
      return null;
    }
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/farms" element={<Farms />} />
        <Route path="/houses" element={<Houses />} />
        <Route path="/flocks" element={<Flocks />} />
        <Route path="/daily-logs" element={<DailyLogs />} />
        <Route path="/vaccinations" element={<Vaccinations />} />
        <Route path="/med-inventory" element={<MedInventory />} />
        <Route path="/feed-inventory" element={<FeedInventory />} />
        <Route path="/sales" element={<Sales />} />
        <Route path="/expenses" element={<Expenses />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/staff" element={<Staff />} />
        <Route path="/profile" element={<ProfileSettings />} />
        <Route path="/suppliers" element={<Suppliers />} />
        <Route path="/hr" element={<HR />} />
        <Route path="/buyers" element={<Buyers />} />
      </Route>
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <QueryClientProvider client={queryClientInstance}>
          <Router>
            <AuthenticatedApp />
          </Router>
          <Toaster />
        </QueryClientProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App