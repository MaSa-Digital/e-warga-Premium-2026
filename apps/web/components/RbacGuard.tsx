import React from 'react';
import { Link } from 'react-router-dom';
import { useProfile } from '../context/ProfileContext';
import { canAccessMenu, PERMISSION_REGISTRY, PLAN_NAMES } from '../utils/rbacPermissions';
import { useMenuCatalog } from '../context/MenuCatalogContext';
import { ShieldAlert, Lock, ArrowLeft, Zap, Sparkles } from 'lucide-react';

interface RbacGuardProps {
  menuKey: string;
  children: React.ReactNode;
}

export const RbacGuard: React.FC<RbacGuardProps> = ({ menuKey, children }) => {
  const { profile } = useProfile();
  const { getName } = useMenuCatalog();
  const userRole = profile.role;
  const allowedMenus = profile.appUser?.allowedMenus || [];
  const tenantPlanCode = profile.tenantPlanCode || 'starter';
  const tenantPlanMenuKeys = profile.tenantPlanMenuKeys || [];

  const checkResult = canAccessMenu(menuKey, userRole, allowedMenus, tenantPlanMenuKeys);

  if (checkResult.allowed) {
    return <>{children}</>;
  }

  const permDef = PERMISSION_REGISTRY[menuKey];
  const menuName = getName(menuKey);
  const requiredPlanName = permDef ? PLAN_NAMES[permDef.minPlan] : 'Paket Lebih Tinggi';

  if (checkResult.reason === 'plan') {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-slate-100 shadow-xl text-center space-y-6">
          <div className="w-16 h-16 bg-amber-50 text-amber-500 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
            <Zap className="w-8 h-8 animate-bounce" />
          </div>
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" /> Feature Lock ({requiredPlanName})
            </span>
            <h2 className="text-xl font-extrabold text-slate-900">
              Fitur {menuName} Belum Termasuk di Paket RT Anda
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Komunitas RT Anda saat ini menggunakan <span className="font-bold text-slate-700">{PLAN_NAMES[tenantPlanCode]}</span>. Halaman ini memerlukan <span className="font-bold text-amber-600">{requiredPlanName}</span>.
            </p>
          </div>

          <div className="bg-slate-50 p-4 rounded-2xl text-left border border-slate-100 text-xs text-slate-600 space-y-1.5">
            <div className="font-bold text-slate-800">Manfaat Pembukaan Fitur:</div>
            <p>• Access ke modul {menuName}</p>
            <p>• Dukungan teknis prioritas & otomatisasi terpadu</p>
          </div>

          <div className="pt-2 space-y-3">
            {profile.role === 'admin' ? (
              <Link
                to="/app/pengaturan?tab=paket"
                className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition-all shadow-lg shadow-slate-900/20 flex items-center justify-center gap-2"
              >
                <Zap className="w-4 h-4 text-amber-400" />
                Upgrade Paket Langganan RT
              </Link>
            ) : (
              <div className="p-3 bg-blue-50 text-blue-700 text-xs rounded-xl font-medium">
                Hubungi Pengurus RT / Admin untuk melakukan upgrade paket.
              </div>
            )}
            <Link
              to="/app"
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs transition-all flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Kembali ke Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-slate-100 shadow-xl text-center space-y-6">
        <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
          <Lock className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 uppercase tracking-wider">
            <ShieldAlert className="w-3.5 h-3.5" /> Akses Ditolak (RBAC)
          </span>
          <h2 className="text-xl font-extrabold text-slate-900">
            Izin Pengguna Terbatas
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            Akun Anda (<span className="font-bold text-slate-700 capitalize">{userRole}</span>) tidak memiliki hak akses untuk membuka halaman <span className="font-bold text-slate-900">{menuName}</span>.
          </p>
        </div>

        <div className="pt-2">
          <Link
            to="/app"
            className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition-all shadow-lg shadow-slate-900/20 flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
};

export default RbacGuard;
