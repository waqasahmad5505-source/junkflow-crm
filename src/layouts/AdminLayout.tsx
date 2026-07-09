import { useState } from 'react';
import { Outlet, Link, useLocation, Navigate, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, Users, UserSquare, FileText, 
  Briefcase, Calendar, Receipt, FileStack, 
  Settings, LogOut, Truck, PieChart, Loader2, Menu, X
} from 'lucide-react';
import { cn } from '../lib/utils';
import { useAppStore } from '../store/DataContext';
import { useAuth } from '../store/AuthContext';
import { supabase } from '../lib/supabase';
import { toast } from 'react-hot-toast';

const sidebarLinks = [
  { name: 'Dashboard', href: '/admin', icon: LayoutDashboard },
  { name: 'Leads', href: '/admin/leads', icon: Users },
  { name: 'Customers', href: '/admin/customers', icon: UserSquare },
  { name: 'Estimates', href: '/admin/estimates', icon: FileText },
  { name: 'Jobs', href: '/admin/jobs', icon: Briefcase },
  { name: 'Schedule', href: '/admin/schedule', icon: Calendar },
  { name: 'Invoices', href: '/admin/invoices', icon: Receipt },
  { name: 'Documents', href: '/admin/documents', icon: FileStack },
  { name: 'Reports', href: '/admin/reports', icon: PieChart },
  { name: 'Settings', href: '/admin/settings', icon: Settings },
];

export function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { data } = useAppStore();
  const { session, profile, loading } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast.success('Logged Out Successfully');
    navigate('/login');
  };

  if (loading) {
     return (
       <div className="flex h-screen items-center justify-center bg-neutral-950">
         <Loader2 className="w-8 h-8 text-neutral-500 animate-spin" />
       </div>
     );
  }

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  const closeSidebar = () => setIsSidebarOpen(false);

  return (
    <div className="flex h-screen w-full bg-neutral-950 overflow-hidden text-neutral-200">
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/80 lg:hidden" 
          onClick={closeSidebar}
        />
      )}

      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 border-r border-neutral-800 bg-neutral-950 flex flex-col shrink-0 flex-shrink-0 transition-transform duration-300 ease-in-out lg:static lg:translate-x-0",
        isSidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="h-16 flex items-center justify-between px-6 border-b border-neutral-800">
          <Link to="/admin" className="flex items-center space-x-2 text-white overflow-hidden" onClick={closeSidebar}>
            {data.settings.companyLogo ? (
                <img src={data.settings.companyLogo} alt="Logo" className="w-6 h-6 object-contain" />
            ) : (
                <Truck className="h-6 w-6" style={{ color: data.settings.primaryColor || '#dc2626' }} />
            )}
            <span className="font-bold tracking-tight text-lg truncate whitespace-nowrap">{data.settings.companyName || 'JunkFlow'}</span>
          </Link>
          <button className="lg:hidden text-neutral-400 hover:text-white" onClick={closeSidebar}>
            <X className="w-6 h-6" />
          </button>
        </div>
        
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1 custom-scrollbar">
          {sidebarLinks.map((link) => {
            const isActive = location.pathname === link.href || (link.href !== '/admin' && location.pathname.startsWith(link.href));
            return (
              <Link
                key={link.name}
                to={link.href}
                onClick={closeSidebar}
                className={cn(
                  "flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                  isActive 
                    ? "bg-red-600/10 text-red-500" 
                    : "text-neutral-400 hover:bg-neutral-900 hover:text-white"
                )}
              >
                <link.icon className={cn("h-5 w-5", isActive ? "text-red-500" : "text-neutral-500")} />
                <span>{link.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-neutral-800 space-y-2">
          <Link to="/" className="flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-medium text-neutral-400 hover:bg-neutral-900 hover:text-white transition-colors">
            <LogOut className="h-5 w-5 text-neutral-500" />
            <span>Go to Website</span>
          </Link>
          <button onClick={handleLogout} className="w-full flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-medium text-neutral-400 hover:bg-neutral-900 hover:text-white transition-colors">
            <LogOut className="h-5 w-5 text-neutral-500" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden bg-black w-full min-w-0">
        <header className="h-16 border-b border-neutral-800 bg-black flex items-center justify-between px-4 sm:px-8 shrink-0">
          <div className="flex items-center">
            <button 
              className="lg:hidden text-neutral-400 hover:text-white mr-4"
              onClick={() => setIsSidebarOpen(true)}
            >
              <Menu className="w-6 h-6" />
            </button>
            <h1 className="text-lg font-semibold text-white capitalize hidden sm:block">
              {location.pathname.split('/').pop() || 'Dashboard'}
            </h1>
          </div>
          <div className="flex items-center space-x-4">
             <div className="text-right hidden sm:block mr-2">
                 <div className="text-sm font-medium text-white">{profile?.full_name || session.user.email}</div>
                 <div className="text-xs text-neutral-400">{profile?.business_name || 'Admin'}</div>
             </div>
             <div className="h-8 w-8 rounded-full bg-neutral-800 border border-neutral-700 flex items-center justify-center font-semibold text-sm shrink-0">
               {profile?.full_name ? profile.full_name[0].toUpperCase() : session.user.email?.[0].toUpperCase() || 'A'}
             </div>
          </div>
        </header>
        
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 relative">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
