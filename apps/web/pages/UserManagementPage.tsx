import React, { useState, useEffect } from 'react';
import { Eye, EyeOff, User, CreditCard, Shield, Lock, CheckCircle2, Sparkles, AlertCircle } from 'lucide-react';
import { sheetService } from '../services/sheetService';
import { AppUser, Resident } from '../types';
import { useProfile } from '../context/ProfileContext';
import AdminPasswordModal from '../components/AdminPasswordModal';
import { useAdminConfirm } from '../hooks/useAdminConfirm';
import { PERMISSION_REGISTRY, isMenuAllowedByPlan, PLAN_NAMES, PlanCode } from '../utils/rbacPermissions';

const UserManagementPage: React.FC = () => {
  const { profile } = useProfile();
  const [users, setUsers] = useState<AppUser[]>([]);
  const [residents, setResidents] = useState<Resident[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const tenantPlanCode = profile.tenantPlanCode || 'starter';
  const tenantPlanMenuKeys = profile.tenantPlanMenuKeys || [];

  const {
    isAdminPasswordModalOpen,
    confirmAdmin,
    onConfirm,
    onClose
  } = useAdminConfirm();
  
  const [formData, setFormData] = useState<AppUser>({
    id: '',
    username: '',
    password: '',
    name: '',
    role: 'warga',
    allowedMenus: []
  });

  useEffect(() => {
    fetchUsers();
    fetchResidents();
  }, []);

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const data = await sheetService.getUsers();
      setUsers(data);
    } catch (error) {
      console.error('Failed to fetch users', error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchResidents = async () => {
    try {
      const data = await sheetService.getResidents();
      setResidents(data);
    } catch (error) {
      console.error('Failed to fetch residents', error);
    }
  };

  const handleOpenModal = (user?: AppUser) => {
    if (user) {
      setEditingId(user.id);
      setFormData({ ...user, password: '', allowedMenus: user.allowedMenus || [] });
    } else {
      setEditingId(null);
      setFormData({
        id: '',
        username: '',
        password: '',
        name: '',
        role: 'warga',
        allowedMenus: []
      });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        const userToUpdate = { ...formData };
        if (!userToUpdate.password) {
          delete userToUpdate.password;
        }
        await sheetService.updateUser(userToUpdate);
      } else {
        await sheetService.addUser({ ...formData, id: Date.now().toString() });
      }
      fetchUsers();
      setIsModalOpen(false);
    } catch (error) {
      console.error('Error saving user', error);
    }
  };

  const handleDelete = async (id: string) => {
    confirmAdmin(async () => {
      try {
        await sheetService.deleteUser(id);
        fetchUsers();
      } catch (error) {
        console.error('Error deleting user', error);
      }
    });
  };

  const handleToggleMenuPermission = (key: string) => {
    const current = formData.allowedMenus || [];
    if (current.includes(key)) {
      setFormData({ ...formData, allowedMenus: current.filter(k => k !== key) });
    } else {
      setFormData({ ...formData, allowedMenus: [...current, key] });
    }
  };

  const handleSetDefaultPermissions = () => {
    const defaults = Object.values(PERMISSION_REGISTRY)
      .filter(p => p.defaultRoles.includes(formData.role) && isMenuAllowedByPlan(p.key, tenantPlanMenuKeys))
      .map(p => p.key);
    setFormData({ ...formData, allowedMenus: defaults });
  };

  const handleSelectAllActivePlan = () => {
    const allActive = Object.values(PERMISSION_REGISTRY)
      .filter(p => isMenuAllowedByPlan(p.key, tenantPlanMenuKeys))
      .map(p => p.key);
    setFormData({ ...formData, allowedMenus: allActive });
  };

  const isSuperAdmin = profile.role === 'admin';

  if (!isSuperAdmin) {
    return <div className="p-8 text-center text-slate-500">Anda tidak memiliki akses ke halaman ini.</div>;
  }

  // Group permissions by Category
  const categories = Array.from(new Set(Object.values(PERMISSION_REGISTRY).map(p => p.category)));

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Manajemen User & RBAC</h1>
          <p className="text-slate-500 text-sm">Kelola peran pengguna dan sesuaikan hak akses menu per paketan tenant.</p>
        </div>
        <button 
          onClick={() => handleOpenModal()}
          className="px-4 py-2 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/20"
        >
          + Tambah User
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs font-bold uppercase tracking-wider">
                <th className="px-6 py-4">Nama</th>
                <th className="px-6 py-4">Username</th>
                <th className="px-6 py-4">Role</th>
                <th className="px-6 py-4">Akses Menu RBAC</th>
                <th className="px-6 py-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-500">Memuat data...</td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-500">Belum ada user.</td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4 font-medium text-slate-900">{user.name}</td>
                    <td className="px-6 py-4 text-slate-600">{user.username}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${
                        user.role === 'admin' ? 'bg-purple-100 text-purple-600' :
                        user.role === 'petugas' ? 'bg-amber-100 text-amber-600' :
                        user.role === 'bendahara' ? 'bg-emerald-100 text-emerald-600' :
                        user.role === 'sekertaris' ? 'bg-blue-100 text-blue-600' :
                        user.role === 'satpam' ? 'bg-orange-100 text-orange-600' :
                        'bg-slate-100 text-slate-600'
                      }`}>
                        {user.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-500 max-w-xs">
                      {user.role === 'admin' ? (
                        <span className="font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded">Full Access (Semua Menu)</span>
                      ) : user.allowedMenus?.length ? (
                        <span className="font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded">Custom RBAC: {user.allowedMenus.length} Menu</span>
                      ) : (
                        <span className="text-slate-400">Default Role ({user.role})</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button 
                          onClick={() => handleOpenModal(user)}
                          className="p-2 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                          title="Edit User & Hak Akses"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                        {profile.role === 'admin' && (
                          <button 
                            onClick={() => handleDelete(user.id)}
                            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                            title="Hapus User"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Edit / Add User */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center shrink-0 bg-slate-900 text-white">
              <div>
                <h2 className="text-lg font-bold">{editingId ? 'Edit User & Matriks RBAC' : 'Tambah User Baru'}</h2>
                <p className="text-xs text-slate-400">Atur kredensial dan izin menu sesuai paket {PLAN_NAMES[tenantPlanCode]}</p>
              </div>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="p-2 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="overflow-y-auto p-6 space-y-6">
              <form id="user-form" onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Nama Lengkap</label>
                    <input 
                      type="text" 
                      required 
                      value={formData.name || ''} 
                      onChange={(e) => setFormData({...formData, name: e.target.value})} 
                      className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none" 
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Username</label>
                    <input 
                      type="text" 
                      required 
                      value={formData.username || ''} 
                      onChange={(e) => setFormData({...formData, username: e.target.value})} 
                      className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none" 
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Password {editingId && '(Kosongkan jika tidak diubah)'}</label>
                    <div className="relative">
                      <input 
                        type={showPassword ? "text" : "password"} 
                        required={!editingId} 
                        value={formData.password || ''} 
                        onChange={(e) => setFormData({...formData, password: e.target.value})} 
                        className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none pr-10" 
                      />
                      <button 
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Role Utama</label>
                    <select 
                      value={formData.role} 
                      onChange={(e) => setFormData({...formData, role: e.target.value as any})} 
                      className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none font-medium"
                    >
                      <option value="admin">Admin (Full Access)</option>
                      <option value="petugas">Petugas RT</option>
                      <option value="staff">Staff Pengurus</option>
                      <option value="bendahara">Bendahara (Kas & Iuran)</option>
                      <option value="sekertaris">Sekertaris (Surat & Administrasi)</option>
                      <option value="satpam">Satpam / Keamanan</option>
                      <option value="warga">Warga (Akses Terbatas)</option>
                    </select>
                  </div>
                </div>

                {formData.role !== 'admin' && (
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <label className="text-xs font-bold text-slate-500">Hubungkan dengan Data Warga</label>
                    <select 
                      value={formData.residentId || ''} 
                      onChange={(e) => {
                        const res = residents.find(r => r.id === e.target.value);
                        setFormData({
                          ...formData, 
                          residentId: e.target.value,
                          noKK: res?.noKK || '',
                          name: res?.kepalaKeluarga || formData.name
                        });
                      }} 
                      className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none"
                    >
                      <option value="">-- Pilih Warga --</option>
                      {residents.map(res => (
                        <option key={res.id} value={res.id}>{res.kepalaKeluarga} - {res.noKK}</option>
                      ))}
                    </select>
                    {formData.noKK && (
                      <div className="flex items-center gap-2 mt-2 text-xs text-amber-600 font-bold bg-amber-50 p-2 rounded-lg">
                        <CreditCard size={14} />
                        Terhubung dengan KK: {formData.noKK}
                      </div>
                    )}
                  </div>
                )}

                {/* RBAC Menu Permission Matrix Selector */}
                <div className="pt-4 border-t border-slate-100 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        <Shield className="w-4 h-4 text-amber-500" />
                        Matriks Hak Akses Menu (Custom RBAC)
                      </h3>
                      <p className="text-xs text-slate-500">Pilih menu yang diizinkan untuk dikunjungi oleh user ini.</p>
                    </div>
                    {formData.role !== 'admin' && (
                      <div className="flex items-center gap-2 text-xs">
                        <button
                          type="button"
                          onClick={handleSetDefaultPermissions}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg transition-colors"
                        >
                          Default Role
                        </button>
                        <button
                          type="button"
                          onClick={handleSelectAllActivePlan}
                          className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-700 font-bold rounded-lg transition-colors"
                        >
                          Semua Menu Paket
                        </button>
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, allowedMenus: [] })}
                          className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-600 font-semibold rounded-lg transition-colors"
                        >
                          Kosongkan
                        </button>
                      </div>
                    )}
                  </div>

                  {formData.role === 'admin' ? (
                    <div className="p-4 bg-purple-50 border border-purple-100 rounded-xl text-xs text-purple-800 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-purple-600 shrink-0" />
                      <span><strong>Role Admin</strong> otomatis memiliki akses ke seluruh menu dan halaman tanpa batasan.</span>
                    </div>
                  ) : (
                    <div className="space-y-5 max-h-72 overflow-y-auto pr-2 custom-scrollbar">
                      {categories.map(cat => {
                        const items = Object.values(PERMISSION_REGISTRY).filter(p => p.category === cat);
                        return (
                          <div key={cat} className="space-y-2">
                            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50 px-3 py-1 rounded-lg">
                              {cat}
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                              {items.map(item => {
                                const allowedByPlan = isMenuAllowedByPlan(item.key, tenantPlanMenuKeys);
                                const isChecked = (formData.allowedMenus || []).includes(item.key) || 
                                  (!formData.allowedMenus?.length && item.defaultRoles.includes(formData.role));

                                return (
                                  <label
                                    key={item.key}
                                    className={`flex items-start gap-3 p-2.5 rounded-xl border transition-all cursor-pointer ${
                                      !allowedByPlan
                                        ? 'bg-slate-50/70 border-slate-100 opacity-60 cursor-not-allowed'
                                        : isChecked
                                        ? 'bg-amber-50/50 border-amber-200'
                                        : 'bg-white border-slate-200 hover:border-slate-300'
                                    }`}
                                  >
                                    <input
                                      type="checkbox"
                                      disabled={!allowedByPlan}
                                      checked={isChecked}
                                      onChange={() => handleToggleMenuPermission(item.key)}
                                      className="mt-0.5 rounded text-amber-500 focus:ring-amber-400 disabled:opacity-50"
                                    />
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center justify-between gap-1">
                                        <span className="text-xs font-bold text-slate-800 truncate">{item.name}</span>
                                        {!allowedByPlan ? (
                                          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-slate-200 text-slate-600 inline-flex items-center gap-0.5">
                                            <Lock size={10} /> {item.minPlan.toUpperCase()}
                                          </span>
                                        ) : item.minPlan !== 'starter' ? (
                                          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-100 text-amber-800 uppercase">
                                            {item.minPlan}
                                          </span>
                                        ) : null}
                                      </div>
                                      <p className="text-[10px] text-slate-500 truncate">{item.description}</p>
                                    </div>
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </form>
            </div>

            <div className="p-4 border-t border-slate-100 flex justify-end gap-3 bg-slate-50">
              <button 
                type="button" 
                onClick={() => setIsModalOpen(false)} 
                className="px-5 py-2 text-slate-600 font-medium hover:bg-slate-200 rounded-xl text-xs transition-colors"
              >
                Batal
              </button>
              <button 
                type="submit" 
                form="user-form"
                className="px-5 py-2 bg-slate-900 text-white font-bold rounded-xl text-xs hover:bg-slate-800 transition-all shadow-md"
              >
                Simpan User & Akses RBAC
              </button>
            </div>
          </div>
        </div>
      )}
      <AdminPasswordModal 
        isOpen={isAdminPasswordModalOpen}
        onClose={onClose}
        onConfirm={onConfirm}
      />
    </div>
  );
};

export default UserManagementPage;
