import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Plus, Star, ListChecks } from 'lucide-react';
import { superadminService } from '../../services/superadminService';
import { Plan } from '../../types';
import { PERMISSION_REGISTRY } from '../../utils/rbacPermissions';

const TOTAL_FEATURES = Object.keys(PERMISSION_REGISTRY).length;

const PackageManagementPage: React.FC = () => {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchPlans = async () => {
    setIsLoading(true);
    try {
      const res = await superadminService.getPlans();
      setPlans(res.items);
    } catch (err) {
      console.error('Gagal memuat paket', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPlans();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Package className="w-6 h-6 text-slate-700" />
            Manajemen Paket
          </h1>
          <p className="text-slate-500 text-sm mt-1">Atur paket langganan dan fitur/menu (RBAC) yang tersedia di tiap paket</p>
        </div>
        <Link
          to="/superadmin/packages/new"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl text-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          Paket Baru
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {isLoading ? (
          <div className="col-span-full p-16 text-center text-slate-500">
            <div className="w-6 h-6 border-2 border-slate-400 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
            Memuat data...
          </div>
        ) : (
          plans.map((plan) => {
            const featureCount = (plan.menuKeys || []).length;
            const pct = TOTAL_FEATURES ? Math.round((featureCount / TOTAL_FEATURES) * 100) : 0;
            return (
              <Link
                key={plan.id}
                to={`/superadmin/packages/${plan.id}`}
                className="group bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4 relative hover:border-slate-300 hover:shadow-md transition-all"
              >
                {plan.highlight && (
                  <span className="absolute top-5 right-5 inline-flex items-center gap-1 text-amber-500">
                    <Star className="w-4 h-4 fill-amber-400" />
                  </span>
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-lg text-slate-900 group-hover:text-indigo-600 transition-colors">{plan.name}</h3>
                    {!plan.isActive && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-500">Nonaktif</span>
                    )}
                  </div>
                  <p className="text-sm text-slate-500 mt-1 line-clamp-2">{plan.description}</p>
                </div>

                <div className="text-2xl font-extrabold text-slate-900">
                  Rp {plan.price.toLocaleString('id-ID')}
                  <span className="text-sm font-medium text-slate-400">/{plan.period === 'yearly' ? 'tahun' : plan.period}</span>
                </div>

                <div className="text-xs text-slate-500">Maks. {plan.maxHouseholds.toLocaleString('id-ID')} KK</div>

                <div className="pt-3 border-t border-slate-100 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 text-slate-500">
                      <ListChecks className="w-3.5 h-3.5" />
                      Fitur aktif (RBAC)
                    </span>
                    <span className="font-semibold text-slate-700">{featureCount}/{TOTAL_FEATURES}</span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>

                <div className="w-full mt-1 py-2 bg-slate-50 group-hover:bg-slate-900 group-hover:text-white text-slate-700 text-center font-semibold rounded-xl text-xs transition-colors">
                  Kelola Paket
                </div>
              </Link>
            );
          })
        )}
      </div>
    </div>
  );
};

export default PackageManagementPage;
