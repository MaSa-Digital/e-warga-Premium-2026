
import React, { useState, useEffect } from 'react';
import { sheetService } from '../services/sheetService';
import { OrganizationMember, Resident } from '../types';
import { Plus, Edit2, Trash2, Save, X, User, Search } from 'lucide-react';
import AdminPasswordModal from '../components/AdminPasswordModal';
import { useAdminConfirm } from '../hooks/useAdminConfirm';
import { useProfile } from '../context/ProfileContext';

const OrganizationPage: React.FC = () => {
  const { profile } = useProfile();
  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [residents, setResidents] = useState<Resident[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<OrganizationMember | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showResidentList, setShowResidentList] = useState(false);

  const {
    isAdminPasswordModalOpen,
    confirmAdmin,
    onConfirm,
    onClose
  } = useAdminConfirm();
  
  const [formData, setFormData] = useState<Partial<OrganizationMember>>({
    position: '',
    name: '',
    period: '',
    order: 0
  });

  useEffect(() => {
    fetchMembers();
    fetchResidents();
  }, []);

  useEffect(() => {
    const seedHumas = async () => {
      if (members.length > 0 && residents.length > 0) {
        const hasHumas = members.some(m => m.position.toLowerCase() === 'humas');
        const hasSeeded = await sheetService.getSystemFlag('humas_seeded');
        
        if (!hasHumas && !hasSeeded) {
          const wachid = residents.find(r => r.kepalaKeluarga.toLowerCase().includes('wachid ansori'));
          if (wachid) {
            const newHumas: OrganizationMember = {
              id: Date.now().toString(),
              position: 'Humas',
              name: wachid.kepalaKeluarga,
              period: '2023-2026',
              order: 5
            };
            try {
              await sheetService.addOrganizationMember(newHumas);
              await sheetService.setSystemFlag('humas_seeded', true);
              fetchMembers();
            } catch (error) {
              console.error('Error seeding Humas:', error);
            }
          }
        }
      }
    };
    seedHumas();
  }, [members, residents]);

  const fetchMembers = async () => {
    try {
      const data = await sheetService.getOrganization();
      if (data && data.length > 0) {
        setMembers(data.sort((a, b) => (a.order || 0) - (b.order || 0)));
      }
    } catch (error) {
      // Only log if not a permission error for warga
      if (profile.role !== 'warga') {
        console.error('Error fetching organization members:', error);
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchResidents = async () => {
    try {
      const data = await sheetService.getResidents();
      if (data && data.length > 0) {
        setResidents(data);
      }
    } catch (error) {
      if (profile.role !== 'warga') {
        console.error('Error fetching residents:', error);
      }
    }
  };

  const handleOpenModal = (member?: OrganizationMember) => {
    if (member) {
      setEditingMember(member);
      setFormData(member);
      setSearchTerm(member.name);
    } else {
      setEditingMember(null);
      setFormData({
        position: '',
        name: '',
        period: '',
        order: members.length + 1
      });
      setSearchTerm('');
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingMember(null);
    setSearchTerm('');
    setShowResidentList(false);
    setFormData({
      position: '',
      name: '',
      period: '',
      order: 0
    });
  };

  const selectResident = (resident: Resident) => {
    setFormData({ ...formData, name: resident.kepalaKeluarga });
    setSearchTerm(resident.kepalaKeluarga);
    setShowResidentList(false);
  };

  const filteredResidents = residents.filter(r => 
    r.kepalaKeluarga.toLowerCase().includes(searchTerm.toLowerCase())
  ).slice(0, 5);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingMember) {
        await sheetService.updateOrganizationMember({ ...editingMember, ...formData } as OrganizationMember);
      } else {
        await sheetService.addOrganizationMember({
          id: Date.now().toString(),
          ...formData
        } as OrganizationMember);
      }
      fetchMembers();
      handleCloseModal();
    } catch (error) {
      console.error('Error saving member:', error);
      alert('Gagal menyimpan data');
    }
  };

  const canEdit = ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'].includes(profile.role);

  const OrganizationCard: React.FC<{ 
    member: OrganizationMember; 
    onEdit: (m: OrganizationMember) => void; 
    onDelete: (id: string) => void;
    isTop?: boolean;
    isSmall?: boolean;
  }> = ({ member, onEdit, onDelete, isTop, isSmall }) => (
    <div className={`bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all relative group ${isTop ? 'p-8 w-64' : isSmall ? 'p-4 w-48' : 'p-6 w-56'}`}>
      {canEdit && (
        <div className="absolute top-3 right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={() => onEdit(member)} className="p-1.5 bg-white border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50">
            <Edit2 size={12} />
          </button>
          <button onClick={() => onDelete(member.id)} className="p-1.5 bg-white border border-slate-200 text-rose-600 rounded-lg hover:bg-rose-50">
            <Trash2 size={12} />
          </button>
        </div>
      )}

      <div className="flex flex-col items-center text-center space-y-3">
        <div className={`${isTop ? 'w-24 h-24' : isSmall ? 'w-14 h-14' : 'w-18 h-18'} bg-slate-100 rounded-full flex items-center justify-center text-slate-400 border-2 border-white shadow-inner overflow-hidden`}>
          <User size={isTop ? 48 : isSmall ? 28 : 36} />
        </div>
        <div>
          <span className={`font-bold uppercase tracking-widest text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full mb-1 inline-block ${isTop ? 'text-[11px]' : 'text-[9px]'}`}>
            {member.position}
          </span>
          <h3 className={`font-bold text-slate-900 leading-tight ${isTop ? 'text-lg' : isSmall ? 'text-sm' : 'text-base'}`}>{member.name}</h3>
          <p className="text-[10px] text-slate-500 font-medium mt-1">Periode {member.period}</p>
        </div>
      </div>
    </div>
  );

  const handleDelete = async (id: string) => {
    confirmAdmin(async () => {
      try {
        await sheetService.deleteOrganizationMember(id);
        fetchMembers();
      } catch (error) {
        console.error('Error deleting member:', error);
        alert('Gagal menghapus data');
      }
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Struktur Organisasi RT</h1>
          <p className="text-slate-500 text-sm">Pengurus Rukun Tetangga periode aktif.</p>
        </div>
        {canEdit && (
          <button
            onClick={() => handleOpenModal()}
            className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-all shadow-lg"
          >
            <Plus size={18} />
            Tambah Pengurus
          </button>
        )}
      </div>

      <div className="flex flex-col items-center space-y-12 py-8">
        {/* Level 1: Ketua (Top) */}
        <div className="flex justify-center w-full">
          {members.filter(m => m.order === 1).map((member) => (
            <div key={member.id} className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-amber-500 to-amber-600 rounded-2xl blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
              <OrganizationCard member={member} onEdit={handleOpenModal} onDelete={handleDelete} isTop />
            </div>
          ))}
        </div>

        {/* Level 2: Sekretaris & Bendahara (Middle) */}
        <div className="flex flex-wrap justify-center gap-8 md:gap-16 w-full relative">
          {/* Connecting Lines (Subtle) */}
          <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-px h-12 bg-slate-200 hidden md:block"></div>
          
          {members.filter(m => m.order > 1 && m.order <= 3).map((member) => (
            <OrganizationCard key={member.id} member={member} onEdit={handleOpenModal} onDelete={handleDelete} />
          ))}
        </div>

        {/* Level 3: Linmas & Others (Base) */}
        <div className="flex flex-wrap justify-center gap-6 w-full relative">
          {/* Connecting Lines (Subtle) */}
          <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-px h-12 bg-slate-200 hidden md:block"></div>
          
          {members.filter(m => m.order > 3).map((member) => (
            <OrganizationCard key={member.id} member={member} onEdit={handleOpenModal} onDelete={handleDelete} isSmall />
          ))}
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl animate-in fade-in zoom-in duration-200">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <h3 className="text-xl font-bold text-slate-900">
                {editingMember ? 'Edit Pengurus' : 'Tambah Pengurus Baru'}
              </h3>
              <button onClick={handleCloseModal} className="text-slate-400 hover:text-slate-600">
                <X size={24} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Jabatan</label>
                <input
                  type="text"
                  required
                  className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none"
                  value={formData.position}
                  onChange={(e) => {
                    const newPosition = e.target.value;
                    setFormData({ ...formData, position: newPosition });
                    if (newPosition.toLowerCase() === 'humas' && !formData.name) {
                      const wachid = residents.find(r => r.kepalaKeluarga.toLowerCase().includes('wachid ansori'));
                      if (wachid) {
                        setFormData(prev => ({ ...prev, name: wachid.kepalaKeluarga }));
                        setSearchTerm(wachid.kepalaKeluarga);
                      }
                    }
                  }}
                  placeholder="Contoh: Ketua RT"
                />
              </div>
              <div className="relative">
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Nama Lengkap (Cari dari Data Warga)</label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none"
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value);
                      setFormData({ ...formData, name: e.target.value });
                      setShowResidentList(true);
                    }}
                    onFocus={() => setShowResidentList(true)}
                    placeholder="Ketik nama untuk mencari..."
                  />
                  <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
                </div>
                
                {showResidentList && searchTerm.length > 0 && (
                  <div className="absolute z-10 w-full mt-1 bg-white border border-slate-100 rounded-xl shadow-xl overflow-hidden">
                    {filteredResidents.length > 0 ? (
                      filteredResidents.map(r => (
                        <button
                          key={r.id}
                          type="button"
                          className="w-full px-4 py-2 text-left text-sm hover:bg-slate-50 flex flex-col border-b border-slate-50 last:border-0"
                          onClick={() => selectResident(r)}
                        >
                          <span className="font-bold text-slate-900">{r.kepalaKeluarga}</span>
                          <span className="text-[10px] text-slate-500 uppercase">Blok {r.blok} No. {r.noRumah}</span>
                        </button>
                      ))
                    ) : (
                      <div className="px-4 py-2 text-xs text-slate-400 italic">Warga tidak ditemukan</div>
                    )}
                  </div>
                )}
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Periode Jabatan</label>
                <input
                  type="text"
                  required
                  className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none"
                  value={formData.period}
                  onChange={(e) => setFormData({ ...formData, period: e.target.value })}
                  placeholder="Contoh: 2023 - 2026"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Urutan Tampilan</label>
                <input
                  type="number"
                  required
                  className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none"
                  value={formData.order}
                  onChange={(e) => setFormData({ ...formData, order: parseInt(e.target.value) })}
                />
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="flex-1 px-6 py-2 bg-slate-100 text-slate-600 font-bold rounded-xl hover:bg-slate-200 transition-all"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 px-6 py-2 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-all shadow-lg"
                >
                  Simpan
                </button>
              </div>
            </form>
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

export default OrganizationPage;
