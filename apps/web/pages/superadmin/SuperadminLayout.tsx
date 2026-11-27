import React from 'react';
import { Navigate, NavLink, Outlet } from 'react-router-dom';
import { Building2, Package, ListChecks, ScrollText, ShieldCheck, LogOut } from 'lucide-react';
import { useSuperadminProfile } from '../../context/SuperadminProfileContext';

const NAV_ITEMS = [
  { name: 'Tenant', path: '/superadmin/tenants', icon: Building2 },
  { name: 'Paket', path: '/superadmin/packages', icon: Package },
  { name: 'Menu RBAC', path: '/superadmin/menu-permissions', icon: ListChecks },
  { name: 'Audit Log', path: '/superadmin/audit-logs', icon: ScrollText },
];

const SuperadminLayout: React.FC = () => {
  const { profile, logout } = useSuperadminProfile();

  if (!profile.isLoggedIn) {
    return <Navigate to="/superadmin/login" replace />;
  }

  return (
    <div className="min-h-screen bg-slate-100 flex">
      <aside className="w-64 bg-slate-950 text-slate-300 flex flex-col shrink-0">
        <div className="px-6 py-6 flex items-center gap-2 border-b border-slate-800">
          <ShieldCheck className="w-6 h-6 text-indigo-400" />
          <div>
            <div className="text-white font-bold text-sm leading-tight">Superadmin</div>
            <div className="text-xs text-slate-500 leading-tight">E-Warga Platform</div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive ? 'bg-indigo-500/10 text-indigo-300' : 'hover:bg-slate-800/70 hover:text-white'
                }`
              }
            >
              <item.icon className="w-4 h-4" />
              {item.name}
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-slate-800">
          <div className="px-3 py-2 text-xs text-slate-500">
            Masuk sebagai <span className="text-slate-300 font-semibold">{profile.admin?.name || profile.admin?.username}</span>
          </div>
          <button
            onClick={logout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium text-rose-400 hover:bg-rose-500/10 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Keluar
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0 p-6 md:p-8">
        <Outlet />
      </main>
    </div>
  );
};

export default SuperadminLayout;
