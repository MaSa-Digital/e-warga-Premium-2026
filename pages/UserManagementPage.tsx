import React, { useState, useEffect } from 'react';
import { Eye, EyeOff, User, CreditCard } from 'lucide-react';
import { sheetService } from '../services/sheetService';
import { AppUser, Resident } from '../types';
import { NAV_ITEMS } from '../constants';
import { useProfile } from '../context/ProfileContext';
import AdminPasswordModal from '../components/AdminPasswordModal';
import { useAdminConfirm } from '../hooks/useAdminConfirm';

const UserManagementPage: React.FC = () => {
  const { profile } = useProfile();
  const [users, setUsers] = useState<AppUser[]>([]);
  const [residents, setResidents] = useState<Resident[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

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
      setFormData({ ...user, password: '' }); // Don't show password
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
        // If password is empty, don't update it (need to handle this in service or here)
        // For local storage, we need to fetch the old user to keep the password if not provided
        // But sheetService.updateUser replaces the object.
        // Let's fetch the old user first.
        const oldUser = users.find(u => u.id === editingId);
        const userToUpdate = { ...formData };
        if (!userToUpdate.password && oldUser) {
          userToUpdate.password = oldUser.password;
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

  const toggleMenuPermission = (path: string) => {
    setFormData(prev => {
      const current = prev.allowedMenus || [];
      if (current.includes(path)) {
        return { ...prev, allowedMenus: current.filter(p => p !== path) };
      } else {
        return { ...prev, allowedMenus: [...current, path] };
      }
    });
  };

  const handleSelectAllMenus = () => {
    setFormData(prev => ({
      ...prev,
      allowedMenus: NAV_ITEMS.map(item => item.path)
    }));
  };

  const handleDeselectAllMenus = () => {
    setFormData(prev => ({
      ...prev,
      allowedMenus: []
    }));
  };

  const isSuperAdmin = profile.role === 'admin';

  if (!isSuperAdmin) {
    return <div className="p-8 text-center text-slate-500">Anda tidak memiliki akses ke halaman ini.</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Manajemen User</h1>
          <p className="text-slate-500">Kelola akses dan peran pengguna sistem.</p>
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
                <th className="px-6 py-4">Akses Menu</th>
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
                        'bg-blue-100 text-blue-600'
                      }`}>
                        {user.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-500 max-w-xs truncate">
                      {user.role === 'admin' ? 'Semua Menu' : user.allowedMenus?.length ? `${user.allowedMenus.length} Menu` : 'Tidak ada'}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button 
                          onClick={() => handleOpenModal(user)}
                          className="p-2 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                        {profile.role === 'admin' && (
                          <button 
                            onClick={() => handleDelete(user.id)}
                            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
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

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center shrink-0">
              <h2 className="text-xl font-bold text-slate-900">{editingId ? 'Edit User' : 'Tambah User Baru'}</h2>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="overflow-y-auto p-6">
              <form onSubmit={handleSubmit} className="space-y-6">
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
                    <label className="text-xs font-bold text-slate-500">Role Akses</label>
                    <select 
                      value={formData.role} 
                      onChange={(e) => setFormData({...formData, role: e.target.value as any})} 
                      className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none"
                    >
                      <option value="admin">Admin (Full Access)</option>
                      <option value="petugas">Petugas (Operasional)</option>
                      <option value="warga">Warga (Akses Terbatas)</option>
                    </select>
                  </div>
                </div>

                {(formData.role === 'warga' || formData.role === 'petugas') && (
                  <div className="space-y-2 pt-4 border-t border-slate-100">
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

                {formData.role !== 'admin' && (
                  <div className="space-y-3 pt-4 border-t border-slate-100">
                    <div className="flex justify-between items-center">
                      <label className="text-sm font-bold text-slate-900">Akses Menu</label>
                      <div className="space-x-2">
                        <button type="button" onClick={handleSelectAllMenus} className="text-xs text-amber-600 font-bold hover:underline">Pilih Semua</button>
                        <span className="text-slate-300">|</span>
                        <button type="button" onClick={handleDeselectAllMenus} className="text-xs text-slate-400 font-bold hover:underline">Hapus Semua</button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {NAV_ITEMS.map((item) => (
                        <label key={item.path} className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 hover:bg-slate-50 cursor-pointer transition-colors">
                          <input 
                            type="checkbox" 
                            checked={formData.allowedMenus.includes(item.path)}
                            onChange={() => toggleMenuPermission(item.path)}
                            className="rounded border-slate-300 text-slate-900 focus:ring-slate-500"
                          />
                          <div className="flex items-center gap-2 text-slate-700">
                            <item.icon />
                            <span className="text-sm font-medium">{item.name}</span>
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 text-slate-600 font-medium hover:bg-slate-100 rounded-xl transition-colors">Batal</button>
                  <button type="submit" className="px-5 py-2.5 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/20">Simpan User</button>
                </div>
              </form>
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
