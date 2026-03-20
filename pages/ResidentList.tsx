
import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { sheetService } from '../services/sheetService';
import { Resident, FamilyMember } from '../types';
import * as XLSX from 'xlsx';
import { Download, Upload } from 'lucide-react';
import { useProfile } from '../context/ProfileContext';
import { excelService } from '../services/excelService';
import AdminPasswordModal from '../components/AdminPasswordModal';
import { useAdminConfirm } from '../hooks/useAdminConfirm';

const ResidentList: React.FC = () => {
  const { profile } = useProfile();
  const [searchParams] = useSearchParams();
  const filterParam = searchParams.get('filter');
  const [residents, setResidents] = useState<Resident[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedResident, setSelectedResident] = useState<Resident | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filterGang, setFilterGang] = useState('');
  const [filterBlok, setFilterBlok] = useState('');
  const [filterPeran, setFilterPeran] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [displayLimit, setDisplayLimit] = useState<number | 'all'>(50);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    isAdminPasswordModalOpen,
    confirmAdmin,
    onConfirm,
    onClose
  } = useAdminConfirm();
  
  // Form States
  const [residentData, setResidentData] = useState<Partial<Resident>>({
    noKK: '',
    statusKK: 'Sukaraya',
    statusRumah: 'Milik Sendiri',
    alamat: 'Perum. Puri Nirwana Residences',
    blok: '',
    noRumah: '',
    rt: '011',
    rw: '008',
    kelurahan: 'Sukaraya',
    kecamatan: 'Karang Bahagia',
    kota: 'Bekasi',
    provinsi: 'Jawa Barat',
    status: 'Aktif'
  });

  const [headData, setHeadData] = useState<Partial<FamilyMember>>({
    nik: '',
    nama: '',
    peran: 'Kepala Keluarga',
    jenisKelamin: 'Laki-Laki',
    agama: 'Islam',
    tempatLahir: '',
    tanggalLahir: '',
    pendidikan: 'SLTA',
    pekerjaan: 'Karyawan Swasta',
    statusPerkawinan: 'Kawin',
    noWhatsapp: ''
  });

  const [customPekerjaanHead, setCustomPekerjaanHead] = useState('');
  const [customPekerjaanMember, setCustomPekerjaanMember] = useState('');
  // const [showPindah, setShowPindah] = useState(false); // Removed in favor of navigation filter

  useEffect(() => {
    fetchResidents();
  }, []);

  const fetchResidents = async () => {
    setLoading(true);
    try {
      const data = await sheetService.getResidents();
      setResidents(data);
    } catch (error) {
      console.error('Error fetching residents:', error);
    } finally {
      setLoading(false);
    }
  };

  const [additionalMembers, setAdditionalMembers] = useState<FamilyMember[]>([]);
  
  // Member Form State
  const [isMemberFormOpen, setIsMemberFormOpen] = useState(false);
  const [memberFormType, setMemberFormType] = useState<'Istri' | 'Anak'>('Istri');
  const [newMember, setNewMember] = useState<Partial<FamilyMember>>({});
  const [editingMemberIndex, setEditingMemberIndex] = useState<number | null>(null);

  const canAddFamily = ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris', 'warga'].includes(profile.role);
  
  const canModifyResident = (resident: Resident) => {
    if (['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'].includes(profile.role)) return true;
    if (profile.role === 'warga' && profile.appUser?.noKK === resident.noKK) return true;
    return false;
  };

  const canDeleteResident = () => {
    return profile.role === 'admin';
  };

  const allIndividuals = residents.flatMap(r => 
    r.members.map((m, idx) => ({
      ...m,
      uid: `${r.id}-${idx}`,
      residentId: r.id,
      noKK: r.noKK,
      alamat: r.alamat,
      blok: r.blok,
      noRumah: r.noRumah,
      rt: r.rt,
      rw: r.rw,
      gang: r.gang,
      familyStatus: r.status,
      fullResident: r
    }))
  );

  const filteredIndividuals = allIndividuals.filter(ind => {
    const searchLower = searchTerm.trim().toLowerCase();
    
    const searchString = `
      ${ind.nama} 
      ${ind.nik} 
      ${ind.noKK} 
      ${ind.blok} 
      ${ind.noRumah} 
      ${ind.blok}/${ind.noRumah}
      ${ind.blok} ${ind.noRumah}
      ${ind.blok}${ind.noRumah}
      ${ind.gang} 
      RT ${ind.rt} 
      RW ${ind.rw} 
      ${ind.alamat} 
      ${ind.pekerjaan}
    `.toLowerCase();

    const matchesSearch = searchString.includes(searchLower);
    
    let matchesStatus = true;
    let matchesSpecialFilter = true;

    if (filterParam === 'pindah') {
      matchesStatus = ind.status === 'Pindah' || ind.familyStatus === 'Pindah';
    } else if (filterParam === 'meninggal') {
      matchesStatus = ind.status === 'Meninggal';
    } else if (filterParam === 'verifikasi') {
      matchesStatus = ind.familyStatus === 'Menunggu Verifikasi';
    } else if (filterParam === 'janda-duda') {
      // Show active families only for janda/duda list
      matchesStatus = (ind.familyStatus === 'Aktif' || !ind.familyStatus) && (ind.status === 'Aktif' || !ind.status);
      const status = (ind.statusPerkawinan || '').toLowerCase();
      matchesSpecialFilter = status.includes('janda') || status.includes('duda') || status.includes('cerai');
    } else {
      // Default: Show active individuals in active families
      matchesStatus = (ind.status === 'Aktif' || !ind.status) && (ind.familyStatus === 'Aktif' || !ind.familyStatus);
    }

    const matchesGang = filterGang ? ind.gang === filterGang : true;
    const matchesBlok = filterBlok ? ind.blok === filterBlok : true;
    const matchesPeran = filterPeran ? ind.peran === filterPeran : true;
    
    // Filter by noKK if user is warga
    const isWarga = profile.role === 'warga';
    const matchesResident = !isWarga || ind.noKK === profile.appUser?.noKK;
    
    return matchesSearch && matchesStatus && matchesGang && matchesBlok && matchesPeran && matchesSpecialFilter && matchesResident;
  });

  const displayedIndividuals = displayLimit === 'all' 
    ? filteredIndividuals 
    : filteredIndividuals.slice(0, displayLimit);

  const gangs = Array.from(new Set(residents.map(r => r.gang).filter(Boolean))).sort();
  const bloks = Array.from(new Set(residents.map(r => r.blok).filter(Boolean))).sort();

  const handleResidentChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setResidentData(prev => ({ ...prev, [name]: value }));
  };

  const handleHeadChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setHeadData(prev => ({ ...prev, [name]: value }));
  };

  const openMemberForm = (type: 'Istri' | 'Anak', index: number | null = null) => {
    setMemberFormType(type);
    setEditingMemberIndex(index);
    setCustomPekerjaanMember('');
    if (index !== null) {
      const member = additionalMembers[index];
      const predefined = ['Belum/Tidak Bekerja', 'Pelajar/Mahasiswa', 'Karyawan Swasta', 'Ibu Rumah Tangga', 'Pedagang'];
      
      if (member.pekerjaan && !predefined.includes(member.pekerjaan)) {
        setNewMember({ ...member, pekerjaan: 'Lainnya' });
        setCustomPekerjaanMember(member.pekerjaan);
      } else {
        setNewMember(member);
      }
    } else {
      setNewMember({
        nik: '',
        nama: '',
        peran: type,
        jenisKelamin: type === 'Istri' ? 'Perempuan' : 'Laki-Laki',
        agama: 'Islam',
        tempatLahir: '',
        tanggalLahir: '',
        pendidikan: 'SD',
        pekerjaan: type === 'Istri' ? 'Ibu Rumah Tangga' : 'Belum/Tidak Bekerja',
        statusPerkawinan: type === 'Istri' ? 'Kawin' : 'Belum Kawin',
        noWhatsapp: '',
        status: 'Aktif'
      });
    }
    setIsMemberFormOpen(true);
  };

  const handleMemberChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setNewMember(prev => ({ ...prev, [name]: value }));
  };

  const saveMember = () => {
    if (newMember.nama && newMember.nik) {
      const memberToSave = { ...newMember };
      if (memberToSave.pekerjaan === 'Lainnya' && customPekerjaanMember) {
        memberToSave.pekerjaan = customPekerjaanMember;
      }

      if (editingMemberIndex !== null) {
        const updated = [...additionalMembers];
        updated[editingMemberIndex] = memberToSave as FamilyMember;
        setAdditionalMembers(updated);
      } else {
        setAdditionalMembers([...additionalMembers, memberToSave as FamilyMember]);
      }
      setIsMemberFormOpen(false);
      setEditingMemberIndex(null);
      setCustomPekerjaanMember('');
    }
  };

  const removeMember = (index: number) => {
    if (window.confirm('Hapus anggota keluarga ini?')) {
      setAdditionalMembers(additionalMembers.filter((_, i) => i !== index));
    }
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(displayedIndividuals.map(ind => ind.residentId));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectRow = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleBulkDelete = async () => {
    confirmAdmin(async () => {
      setLoading(true);
      try {
        // Process in batches of 3 to avoid rate limits and CORS errors
        const batchSize = 3;
        for (let i = 0; i < selectedIds.length; i += batchSize) {
          const batch = selectedIds.slice(i, i + batchSize);
          await Promise.all(batch.map(id => sheetService.deleteResident(id)));
          // Small delay between batches
          await new Promise(resolve => setTimeout(resolve, 300));
        }
        
        await fetchResidents();
        setSelectedIds([]);
      } catch (error) {
        console.error('Error deleting multiple residents:', error);
        alert('Terjadi kesalahan saat menghapus data. Sebagian data mungkin sudah terhapus.');
        // Refresh to show current state even if error occurred
        fetchResidents();
      } finally {
        setLoading(false);
      }
    });
  };

  const handleVerify = async (resident: Resident, approve: boolean) => {
    if (window.confirm(`Apakah Anda yakin ingin ${approve ? 'menyetujui' : 'menolak'} pendaftaran ini?`)) {
      setLoading(true);
      try {
        if (approve) {
          await sheetService.updateResident({
            ...resident,
            status: 'Aktif'
          });
        } else {
          // If rejected, we might want to delete the resident and the user
          // For now, just delete the resident
          await sheetService.deleteResident(resident.id);
          // Ideally also find and delete the associated user
          const users = await sheetService.getUsers();
          const user = users.find(u => u.residentId === resident.id);
          if (user) {
            await sheetService.deleteUser(user.id);
          }
        }
        await fetchResidents();
      } catch (error) {
        console.error('Error verifying resident:', error);
      } finally {
        setLoading(false);
      }
    }
  };

  const openAddModal = () => {
    setEditingId(null);
    setResidentData({
      noKK: '',
      statusKK: 'Sukaraya',
      statusRumah: 'Milik Sendiri',
      alamat: 'Perum. Puri Nirwana Residences',
      blok: '',
      noRumah: '',
      rt: '011',
      rw: '008',
      kelurahan: 'Sukaraya',
      kecamatan: 'Karang Bahagia',
      kota: 'Bekasi',
      provinsi: 'Jawa Barat',
      statusDues: 'Lunas',
      gang: 'Gang 1'
    });
    setHeadData({
      nik: '',
      nama: '',
      peran: 'Kepala Keluarga',
      jenisKelamin: 'Laki-Laki',
      agama: 'Islam',
      tempatLahir: '',
      tanggalLahir: '',
      pendidikan: 'SLTA',
      pekerjaan: 'Karyawan Swasta',
      statusPerkawinan: 'Kawin',
      noWhatsapp: '',
      status: 'Aktif'
    });
    setAdditionalMembers([]);
    setCustomPekerjaanHead('');
    setIsModalOpen(true);
  };

  const openEditModal = (resident: Resident) => {
    setEditingId(resident.id);
    setResidentData({
      noKK: resident.noKK,
      statusKK: resident.statusKK,
      statusRumah: resident.statusRumah,
      alamat: resident.alamat,
      blok: resident.blok,
      noRumah: resident.noRumah,
      rt: resident.rt,
      rw: resident.rw,
      kelurahan: resident.kelurahan,
      kecamatan: resident.kecamatan,
      kota: resident.kota,
      provinsi: resident.provinsi,
      gang: resident.gang || 'Gang 1',
      status: resident.status || 'Aktif'
    });
    
    const head = resident.members.find(m => m.peran === 'Kepala Keluarga') || resident.members[0];
    
    const predefined = ['Karyawan Swasta', 'PNS', 'Wiraswasta', 'Buruh', 'Pedagang'];
    if (head.pekerjaan && !predefined.includes(head.pekerjaan)) {
      setHeadData({ ...head, pekerjaan: 'Lainnya' });
      setCustomPekerjaanHead(head.pekerjaan);
    } else {
      setHeadData(head);
      setCustomPekerjaanHead('');
    }

    setAdditionalMembers(resident.members.filter(m => m.peran !== 'Kepala Keluarga'));
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    confirmAdmin(async () => {
      try {
        const residentToDelete = residents.find(r => r.id === id);
        await sheetService.deleteResident(id);
        if (residentToDelete) {
          sheetService.addActivityLog('DELETE', 'Data Warga', `Menghapus data warga: ${residentToDelete.kepalaKeluarga}`, profile.name);
        }
        fetchResidents();
      } catch (error) {
        console.error('Error deleting resident:', error);
      }
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation: Duplicate KK
    const duplicateKK = residents.find(r => r.noKK === residentData.noKK && r.id !== editingId);
    if (duplicateKK) {
      alert('Nomor Kartu Keluarga sudah terdaftar!');
      return;
    }

    const finalHeadData = { ...headData };
    if (finalHeadData.pekerjaan === 'Lainnya' && customPekerjaanHead) {
      finalHeadData.pekerjaan = customPekerjaanHead;
    }

    const fullHeadData = finalHeadData as FamilyMember;
    const allMembers = [fullHeadData, ...additionalMembers];

    const residentToSave: Resident = {
      id: editingId || Date.now().toString(),
      ...residentData as Resident,
      kepalaKeluarga: headData.nama || '',
      noWhatsapp: headData.noWhatsapp || '',
      members: allMembers,
      status: residentData.status || 'Aktif'
    };

    try {
      if (editingId) {
        await sheetService.updateResident(residentToSave);
        sheetService.addActivityLog('UPDATE', 'Data Warga', `Memperbarui data warga: ${residentToSave.kepalaKeluarga}`, profile.name);
      } else {
        await sheetService.addResident(residentToSave);
        sheetService.addActivityLog('CREATE', 'Data Warga', `Menambahkan warga baru: ${residentToSave.kepalaKeluarga}`, profile.name);
      }
      
      await fetchResidents();
      setIsModalOpen(false);
      alert('Data berhasil disimpan!');
    } catch (error: any) {
      console.error('Error saving resident:', error);
      if (error?.code === 401 || error?.code === 403) {
        alert('Gagal menyimpan: Anda tidak memiliki izin untuk mengubah data ini. Silakan hubungi Admin jika Anda merasa ini adalah kesalahan.');
      } else {
        alert('Gagal menyimpan data: ' + (error?.message || 'Terjadi kesalahan sistem.'));
      }
    }
  };

  const handleExport = () => {
    const dataToExport: any[] = [];
    
    residents.forEach(r => {
      r.members.forEach(m => {
        dataToExport.push({
          'No KK': r.noKK,
          'Kepala Keluarga': r.kepalaKeluarga,
          'Alamat': r.alamat,
          'Blok': r.blok,
          'No Rumah': r.noRumah,
          'Gang': r.gang,
          'RT': r.rt,
          'RW': r.rw,
          'Kelurahan': r.kelurahan,
          'Kecamatan': r.kecamatan,
          'Kota': r.kota,
          'Provinsi': r.provinsi,
          'Status Rumah': r.statusRumah,
          'Status Warga': r.status,
          'Status Individu': m.status || 'Aktif',
          'NIK': m.nik,
          'Nama': m.nama,
          'Peran': m.peran,
          'Jenis Kelamin': m.jenisKelamin,
          'Agama': m.agama,
          'Tempat Lahir': m.tempatLahir,
          'Tanggal Lahir': m.tanggalLahir,
          'Pendidikan': m.pendidikan,
          'Pekerjaan': m.pekerjaan,
          'Status Perkawinan': m.statusPerkawinan,
          'WhatsApp': m.noWhatsapp
        });
      });
    });

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Data Warga");
    XLSX.writeFile(wb, `Data_Warga_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    try {
      const data = await excelService.readExcel(file);

      // Group by No KK
      const groupedData: { [key: string]: any } = {};
      data.forEach(row => {
        const noKK = row['No KK'];
        if (!noKK) return;
        
        if (!groupedData[noKK]) {
          groupedData[noKK] = {
            noKK: String(noKK),
            statusKK: 'Sukaraya',
            statusRumah: row['Status Rumah'] || 'Milik Sendiri',
            alamat: row['Alamat'] || 'Perum. Puri Nirwana Residences',
            blok: String(row['Blok'] || ''),
            noRumah: String(row['No Rumah'] || ''),
            rt: String(row['RT'] || '011'),
            rw: String(row['RW'] || '008'),
            kelurahan: row['Kelurahan'] || 'Sukaraya',
            kecamatan: row['Kecamatan'] || 'Karang Bahagia',
            kota: row['Kota'] || 'Bekasi',
            provinsi: row['Provinsi'] || 'Jawa Barat',
            gang: row['Gang'] || 'Gang 1',
            status: row['Status Warga'] || 'Aktif',
            members: []
          };
        }

        if (row['Nama']) {
          groupedData[noKK].members.push({
            nik: String(row['NIK'] || ''),
            nama: row['Nama'] || '',
            peran: row['Peran'] || 'Anggota',
            jenisKelamin: row['Jenis Kelamin'] || 'Laki-Laki',
            agama: row['Agama'] || 'Islam',
            tempatLahir: row['Tempat Lahir'] || '',
            tanggalLahir: row['Tanggal Lahir'] ? excelService.formatDate(row['Tanggal Lahir']) : '',
            pendidikan: row['Pendidikan'] || 'SLTA',
            pekerjaan: row['Pekerjaan'] || 'Lainnya',
            statusPerkawinan: row['Status Perkawinan'] || 'Kawin',
            noWhatsapp: String(row['WhatsApp'] || ''),
            status: row['Status Individu'] || 'Aktif'
          });
        }
      });

      const residentsToSave: Resident[] = Object.values(groupedData).map(group => {
        const head = group.members.find((m: any) => m.peran === 'Kepala Keluarga') || group.members[0];
        return {
          id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
          ...group,
          kepalaKeluarga: head?.nama || 'Unknown',
          noWhatsapp: head?.noWhatsapp || ''
        };
      });

      if (residentsToSave.length > 0) {
        if (window.confirm(`Impor ${residentsToSave.length} data keluarga warga?`)) {
          await sheetService.bulkAddToCollection('residents', residentsToSave);
          await fetchResidents();
          alert('Data warga berhasil diimpor!');
        }
      } else {
        alert('Tidak ada data valid untuk diimpor.');
      }
    } catch (error) {
      console.error('Error importing data:', error);
      alert('Gagal mengimpor data. Pastikan format file benar.');
    } finally {
      setLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const calculateAge = (birthDate: string) => {
    if (!birthDate) return 0;
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-slate-900 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Data Warga</h1>
          <p className="text-slate-500 text-sm">Kelola data keluarga, alamat, dan kontak warga.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canAddFamily && (
            <button 
              onClick={openAddModal}
              className="inline-flex items-center justify-center px-4 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-semibold hover:bg-slate-800 transition-all shadow-md"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              Tambah Keluarga
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="relative flex-1 w-full max-w-md">
            <input 
              type="text" 
              placeholder="Cari Nama, NIK, No KK, Blok, atau Gang..." 
              className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            {selectedIds.length > 0 && (
              <div className="flex items-center gap-3 animate-fadeIn mr-2">
                <span className="text-sm font-bold text-slate-900 bg-slate-100 px-3 py-2 rounded-xl border border-slate-200">
                  {selectedIds.length} Terpilih
                </span>
                {profile.role === 'admin' && (
                  <button 
                    onClick={handleBulkDelete}
                    className="inline-flex items-center justify-center px-4 py-2.5 bg-rose-50 text-rose-600 border border-rose-200 rounded-xl text-sm font-semibold hover:bg-rose-100 transition-all shadow-sm"
                  >
                    Hapus
                  </button>
                )}
              </div>
            )}
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Peran:</span>
              <select 
                value={filterPeran}
                onChange={(e) => setFilterPeran(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold outline-none focus:ring-2 focus:ring-amber-500/20"
              >
                <option value="">Semua</option>
                <option value="Kepala Keluarga">Kepala Keluarga</option>
                <option value="Istri">Istri</option>
                <option value="Anak">Anak</option>
                <option value="Anggota">Anggota</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Gang:</span>
              <select 
                value={filterGang}
                onChange={(e) => setFilterGang(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold outline-none focus:ring-2 focus:ring-amber-500/20"
              >
                <option value="">Semua</option>
                {gangs.map(g => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Blok:</span>
              <select 
                value={filterBlok}
                onChange={(e) => setFilterBlok(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold outline-none focus:ring-2 focus:ring-amber-500/20"
              >
                <option value="">Semua</option>
                {bloks.map(b => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Tampilkan:</span>
              <select 
                value={displayLimit}
                onChange={(e) => setDisplayLimit(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold outline-none focus:ring-2 focus:ring-amber-500/20"
              >
                <option value={10}>10</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
                <option value={500}>500</option>
                <option value="all">Semua</option>
              </select>
            </div>
            <div className="flex items-center gap-2 ml-auto md:ml-0">
              {/* Status filter is now handled via navigation */}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50 text-slate-500 text-xs font-bold uppercase tracking-wider">
                <th className="px-6 py-4 w-10">
                  <input 
                    type="checkbox" 
                    onChange={handleSelectAll}
                    checked={displayedIndividuals.length > 0 && displayedIndividuals.every(ind => selectedIds.includes(ind.residentId))}
                    className="rounded border-slate-300 text-slate-900 focus:ring-slate-500"
                  />
                </th>
                <th className="px-6 py-4">No KK</th>
                <th className="px-6 py-4">NIK</th>
                <th className="px-6 py-4">Nama</th>
                <th className="px-6 py-4">Peran</th>
                <th className="px-6 py-4">L/P</th>
                <th className="px-6 py-4">Tempat, Tgl Lahir</th>
                <th className="px-6 py-4">Pekerjaan</th>
                <th className="px-6 py-4">Alamat & Blok</th>
                <th className="px-6 py-4">WhatsApp</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayedIndividuals.map((ind) => (
                <tr key={ind.uid} className={`hover:bg-slate-50/50 transition-colors ${selectedIds.includes(ind.residentId) ? 'bg-slate-50' : ''}`}>
                  <td className="px-6 py-4">
                    <input 
                      type="checkbox" 
                      checked={selectedIds.includes(ind.residentId)}
                      onChange={() => handleSelectRow(ind.residentId)}
                      className="rounded border-slate-300 text-slate-900 focus:ring-slate-500"
                    />
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-xs text-slate-400 font-mono">{ind.noKK}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-xs text-slate-400 font-mono">
                      {ind.nik}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className="font-semibold text-slate-900 text-sm">{ind.nama}</div>
                      {ind.isPetugas && (
                        <span className="px-1.5 py-0.5 bg-amber-100 text-amber-700 text-[10px] font-bold rounded flex items-center gap-1">
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                          </svg>
                          PETUGAS
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-xs text-slate-600 font-medium">{ind.peran}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-xs text-slate-600">
                      {ind.jenisKelamin === 'Laki-Laki' ? 'L' : 'P'}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-xs text-slate-600">
                      {ind.tempatLahir}, {ind.tanggalLahir}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-xs text-slate-600 truncate max-w-[120px]">
                      {ind.pekerjaan}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-slate-700">{ind.alamat}</div>
                    <div className="text-xs text-slate-400">{ind.gang} • Blok {ind.blok} No {ind.noRumah} • RT {ind.rt}/RW {ind.rw}</div>
                  </td>
                  <td className="px-6 py-4">
                    <a href={`https://wa.me/${ind.noWhatsapp}`} className="inline-flex items-center text-emerald-600 hover:text-emerald-700 text-sm font-medium">
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 mr-1.5" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.246 2.248 3.484 5.232 3.484 8.412-.003 6.557-5.338 11.892-11.893 11.892-1.997-.001-3.951-.5-5.688-1.448l-6.309 1.656zm6.224-3.92s.149.088.407.234c1.562.884 3.35 1.352 5.182 1.353 5.817 0 10.547-4.728 10.55-10.547.002-2.82-1.1-5.47-3.098-7.468-1.999-1.999-4.648-3.099-7.464-3.1-5.821 0-10.548 4.732-10.551 10.549 0 2.052.54 4.053 1.562 5.8l-.234-.408-1.082 3.951 4.052-1.064h.268z" />
                      </svg>
                      {ind.noWhatsapp}
                    </a>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      ind.familyStatus === 'Menunggu Verifikasi' ? 'bg-amber-100 text-amber-700' :
                      ind.status === 'Meninggal' || ind.familyStatus === 'Meninggal' ? 'bg-slate-100 text-slate-600' : 
                      ind.status === 'Pindah' || ind.familyStatus === 'Pindah' ? 'bg-rose-100 text-rose-600' : 
                      'bg-emerald-100 text-emerald-600'
                    }`}>
                      {ind.familyStatus === 'Menunggu Verifikasi' ? 'Menunggu Verifikasi' : (ind.status || ind.familyStatus || 'Aktif')}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex gap-2">
                      {ind.familyStatus === 'Menunggu Verifikasi' && (profile.role === 'admin' || profile.role === 'petugas') && (
                        <>
                          <button 
                            onClick={() => handleVerify(ind.fullResident, true)}
                            className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                            title="Setujui"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                          </button>
                          <button 
                            onClick={() => handleVerify(ind.fullResident, false)}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                            title="Tolak"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </>
                      )}
                      <button 
                        onClick={() => {
                          setSelectedResident(ind.fullResident);
                          setIsDetailModalOpen(true);
                        }}
                        className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                        title="Lihat Detail"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      </button>
                      {canModifyResident(ind.fullResident) && (
                        <button 
                          onClick={() => openEditModal(ind.fullResident)}
                          className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                          title="Edit"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                      )}
                      {canDeleteResident() && (
                        <button 
                          onClick={() => handleDelete(ind.residentId)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          title="Hapus"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Modal */}
      {isDetailModalOpen && selectedResident && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center shrink-0">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Detail Data Keluarga</h2>
                <p className="text-xs text-slate-500">No. KK: {selectedResident.noKK}</p>
              </div>
              <button 
                onClick={() => setIsDetailModalOpen(false)}
                className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="overflow-y-auto p-6 space-y-8">
              {/* Section: Alamat */}
              <section className="grid grid-cols-2 gap-6">
                <div className="col-span-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Alamat Lengkap</label>
                  <p className="text-sm text-slate-900 font-medium">{selectedResident.alamat}</p>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Blok / No / Gang</label>
                  <p className="text-sm text-slate-900 font-medium">{selectedResident.blok} No. {selectedResident.noRumah} • {selectedResident.gang}</p>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">RT / RW</label>
                  <p className="text-sm text-slate-900 font-medium">{selectedResident.rt} / {selectedResident.rw}</p>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Status Rumah</label>
                  <p className="text-sm text-slate-900 font-medium">{selectedResident.statusRumah}</p>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Status Warga</label>
                  <p className={`text-sm font-bold ${selectedResident.status === 'Pindah' ? 'text-rose-600' : 'text-emerald-600'}`}>{selectedResident.status || 'Aktif'}</p>
                </div>
              </section>

              {/* Section: Anggota Keluarga */}
              <section>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3 block">Daftar Anggota Keluarga ({selectedResident.members.length})</label>
                <div className="space-y-3">
                  {selectedResident.members.map((m, idx) => (
                    <div key={idx} className="p-4 rounded-xl border border-slate-100 bg-slate-50/50">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <p className="text-sm font-bold text-slate-900">{m.nama}</p>
                          <p className="text-xs text-slate-500">{m.peran} • {m.nik}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          {m.status && m.status !== 'Aktif' && (
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${m.status === 'Meninggal' ? 'bg-rose-50 text-rose-600 border border-rose-100' : 'bg-slate-100 text-slate-600 border border-slate-200'}`}>
                              {m.status}
                            </span>
                          )}
                          <span className="px-2 py-0.5 rounded bg-white border border-slate-100 text-[10px] font-bold text-slate-600 uppercase">{m.jenisKelamin}</span>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-y-2 gap-x-4 mt-3 pt-3 border-t border-slate-100">
                        <div>
                          <p className="text-[9px] text-slate-400 uppercase font-bold">TTL / Usia</p>
                          <p className="text-xs text-slate-700">{m.tempatLahir}, {m.tanggalLahir} ({calculateAge(m.tanggalLahir)} Thn)</p>
                        </div>
                        <div>
                          <p className="text-[9px] text-slate-400 uppercase font-bold">Pekerjaan</p>
                          <p className="text-xs text-slate-700">{m.pekerjaan}</p>
                        </div>
                        <div>
                          <p className="text-[9px] text-slate-400 uppercase font-bold">Pendidikan</p>
                          <p className="text-xs text-slate-700">{m.pendidikan}</p>
                        </div>
                        <div>
                          <p className="text-[9px] text-slate-400 uppercase font-bold">Status</p>
                          <p className="text-xs text-slate-700">{m.statusPerkawinan}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        </div>
      )}

      {/* Main Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center shrink-0">
              <h2 className="text-xl font-bold text-slate-900">{editingId ? 'Edit Data Keluarga' : 'Tambah Keluarga Baru'}</h2>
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
            <form onSubmit={handleSubmit} className="space-y-8">
              {/* Data Kartu Keluarga */}
              <section>
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 pb-2 border-b border-slate-100">Data Kartu Keluarga</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Nomor KK</label>
                    <input type="text" name="noKK" required value={residentData.noKK || ''} onChange={handleResidentChange} className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none" placeholder="3201..." />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Status KK</label>
                    <input type="text" name="statusKK" value={residentData.statusKK || ''} onChange={handleResidentChange} className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm bg-slate-50" readOnly />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Status Rumah</label>
                    <select name="statusRumah" value={residentData.statusRumah || ''} onChange={handleResidentChange} className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none">
                      <option value="Milik Sendiri">Milik Sendiri</option>
                      <option value="Kontrak">Kontrak</option>
                      <option value="Sewa">Sewa</option>
                      <option value="Menumpang">Menumpang</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Status Warga</label>
                    <select name="status" value={residentData.status || ''} onChange={handleResidentChange} className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none">
                      <option value="Aktif">Aktif</option>
                      <option value="Pindah">Pindah</option>
                      <option value="Meninggal">Meninggal</option>
                    </select>
                  </div>
                </div>
              </section>

              {/* Data Kepala Keluarga */}
              <section>
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 pb-2 border-b border-slate-100">Data Kepala Keluarga</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">NIK</label>
                    <input type="text" name="nik" required value={headData.nik || ''} onChange={handleHeadChange} className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Nama Lengkap</label>
                    <input type="text" name="nama" required value={headData.nama || ''} onChange={handleHeadChange} className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Jenis Kelamin</label>
                    <select name="jenisKelamin" value={headData.jenisKelamin || ''} onChange={handleHeadChange} className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none">
                      <option value="Laki-Laki">Laki-Laki</option>
                      <option value="Perempuan">Perempuan</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Agama</label>
                    <select name="agama" value={headData.agama || ''} onChange={handleHeadChange} className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none">
                      <option value="Islam">Islam</option>
                      <option value="Kristen">Kristen</option>
                      <option value="Katolik">Katolik</option>
                      <option value="Hindu">Hindu</option>
                      <option value="Buddha">Buddha</option>
                      <option value="Konghucu">Konghucu</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Tempat Lahir</label>
                    <input type="text" name="tempatLahir" value={headData.tempatLahir || ''} onChange={handleHeadChange} className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Tanggal Lahir</label>
                    <input type="date" name="tanggalLahir" value={headData.tanggalLahir || ''} onChange={handleHeadChange} className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Pendidikan</label>
                    <select name="pendidikan" value={headData.pendidikan || ''} onChange={handleHeadChange} className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none">
                      <option value="Belum Sekolah">Belum Sekolah</option>
                      <option value="TK">TK</option>
                      <option value="SD">SD</option>
                      <option value="SLTP">SLTP</option>
                      <option value="SLTA">SLTA</option>
                      <option value="D3">D3</option>
                      <option value="S1">S1</option>
                      <option value="S2">S2</option>
                      <option value="S3">S3</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Pekerjaan</label>
                    <select name="pekerjaan" value={headData.pekerjaan || ''} onChange={handleHeadChange} className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none">
                      <option value="Karyawan Swasta">Karyawan Swasta</option>
                      <option value="PNS">PNS</option>
                      <option value="Wiraswasta">Wiraswasta</option>
                      <option value="Buruh">Buruh</option>
                      <option value="Pedagang">Pedagang</option>
                      <option value="Lainnya">Lainnya</option>
                    </select>
                    {headData.pekerjaan === 'Lainnya' && (
                      <input 
                        type="text" 
                        placeholder="Sebutkan pekerjaan..." 
                        value={customPekerjaanHead || ''}
                        onChange={(e) => setCustomPekerjaanHead(e.target.value)}
                        className="w-full px-4 py-2 mt-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none"
                      />
                    )}
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Status Perkawinan</label>
                    <select name="statusPerkawinan" value={headData.statusPerkawinan || ''} onChange={handleHeadChange} className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none">
                      <option value="Kawin">Kawin</option>
                      <option value="Belum Kawin">Belum Kawin</option>
                      <option value="Cerai Hidup">Cerai Hidup</option>
                      <option value="Cerai Mati">Cerai Mati</option>
                      <option value="Janda">Janda</option>
                      <option value="Duda">Duda</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Status Individu</label>
                    <select name="status" value={headData.status || 'Aktif'} onChange={handleHeadChange} className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none">
                      <option value="Aktif">Aktif</option>
                      <option value="Meninggal">Meninggal</option>
                      <option value="Pindah">Pindah</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">WhatsApp</label>
                    <input type="tel" name="noWhatsapp" value={headData.noWhatsapp || ''} onChange={handleHeadChange} className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none" />
                  </div>
                  {profile.role === 'admin' && (
                    <div className="space-y-2 flex items-center gap-3 pt-6">
                      <input 
                        type="checkbox" 
                        id="isPetugasHead"
                        checked={headData.isPetugas || false} 
                        onChange={(e) => setHeadData({...headData, isPetugas: e.target.checked})} 
                        className="rounded border-slate-300 text-amber-600 focus:ring-amber-500" 
                      />
                      <label htmlFor="isPetugasHead" className="text-sm font-bold text-slate-700 cursor-pointer">Tunjuk Sebagai Petugas</label>
                    </div>
                  )}
                </div>
              </section>

              {/* Anggota Keluarga Tambahan */}
              <section>
                <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-100">
                  <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Anggota Keluarga Lainnya</h3>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => openMemberForm('Istri')} className="px-3 py-1.5 bg-pink-50 text-pink-600 text-xs font-bold rounded-lg hover:bg-pink-100 transition-colors">
                      + Tambah Istri
                    </button>
                    <button type="button" onClick={() => openMemberForm('Anak')} className="px-3 py-1.5 bg-blue-50 text-blue-600 text-xs font-bold rounded-lg hover:bg-blue-100 transition-colors">
                      + Tambah Anak
                    </button>
                  </div>
                </div>
                
                {additionalMembers.length > 0 ? (
                  <div className="space-y-2">
                    {additionalMembers.map((m, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                        <div>
                          <p className="text-sm font-bold text-slate-900">{m.nama}</p>
                          <p className="text-xs text-slate-500">{m.peran} • {m.nik}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          {m.status && m.status !== 'Aktif' && (
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${m.status === 'Meninggal' ? 'bg-rose-50 text-rose-600 border border-rose-100' : 'bg-slate-100 text-slate-600 border border-slate-200'}`}>
                              {m.status}
                            </span>
                          )}
                          <span className="text-[10px] font-bold text-slate-400 uppercase mr-2">{m.jenisKelamin}</span>
                          <button 
                            type="button" 
                            onClick={() => openMemberForm(m.peran as 'Istri' | 'Anak', idx)}
                            className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </button>
                          <button 
                            type="button" 
                            onClick={() => removeMember(idx)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-400 italic text-center py-4">Belum ada anggota keluarga tambahan.</p>
                )}
              </section>

              {/* Data Alamat */}
              <section>
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 pb-2 border-b border-slate-100">Data Alamat</h3>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Alamat</label>
                    <input type="text" name="alamat" value={residentData.alamat} onChange={handleResidentChange} className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none" />
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500">Blok (Huruf)</label>
                      <input type="text" name="blok" required value={residentData.blok} onChange={(e) => {
                        const val = e.target.value.replace(/[^a-zA-Z]/g, '');
                        setResidentData({...residentData, blok: val});
                      }} className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500">No. Rumah (Angka)</label>
                      <input type="text" name="noRumah" required value={residentData.noRumah} onChange={(e) => {
                        const val = e.target.value.replace(/[^0-9]/g, '');
                        setResidentData({...residentData, noRumah: val});
                      }} className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500">Pilih Gang</label>
                      <select 
                        name="gang" 
                        value={residentData.gang} 
                        onChange={handleResidentChange} 
                        className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none"
                      >
                        {['Gang 1', 'Gang 2', 'Gang 3', 'Gang 4', 'Gang Li', 'Gang Li Rusa'].map(g => (
                          <option key={g} value={g}>{g}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500">RT</label>
                      <input type="text" name="rt" value={residentData.rt} onChange={handleResidentChange} className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm bg-slate-50" readOnly />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500">RW</label>
                      <input type="text" name="rw" value={residentData.rw} onChange={handleResidentChange} className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm bg-slate-50" readOnly />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500">Kelurahan</label>
                      <input type="text" name="kelurahan" value={residentData.kelurahan || ''} onChange={handleResidentChange} className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm bg-slate-50" readOnly />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500">Kecamatan</label>
                      <input type="text" name="kecamatan" value={residentData.kecamatan || ''} onChange={handleResidentChange} className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm bg-slate-50" readOnly />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500">Kota/Kabupaten</label>
                      <input type="text" name="kota" value={residentData.kota || ''} onChange={handleResidentChange} className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm bg-slate-50" readOnly />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500">Provinsi</label>
                      <input type="text" name="provinsi" value={residentData.provinsi || ''} onChange={handleResidentChange} className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm bg-slate-50" readOnly />
                    </div>
                  </div>
                </div>
              </section>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 text-slate-600 font-medium hover:bg-slate-100 rounded-xl transition-colors">Batal</button>
                <button type="submit" className="px-5 py-2.5 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/20">Simpan Data</button>
              </div>
            </form>
            </div>
          </div>
        </div>
      )}

      {/* Member Form Modal */}
      {isMemberFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <h3 className="text-lg font-bold text-slate-900">{editingMemberIndex !== null ? 'Edit' : 'Tambah'} Data {memberFormType}</h3>
              <button onClick={() => { setIsMemberFormOpen(false); setEditingMemberIndex(null); }} className="text-slate-400 hover:text-slate-600">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500">NIK</label>
                <input type="text" name="nik" value={newMember.nik || ''} onChange={handleMemberChange} className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500">Nama Lengkap</label>
                <input type="text" name="nama" value={newMember.nama || ''} onChange={handleMemberChange} className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500">Jenis Kelamin</label>
                {memberFormType === 'Istri' ? (
                  <input type="text" value="Perempuan" readOnly className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm bg-slate-50" />
                ) : (
                  <select name="jenisKelamin" value={newMember.jenisKelamin || ''} onChange={handleMemberChange} className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none">
                    <option value="Laki-Laki">Laki-Laki</option>
                    <option value="Perempuan">Perempuan</option>
                  </select>
                )}
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500">Agama</label>
                <select name="agama" value={newMember.agama || ''} onChange={handleMemberChange} className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none">
                  <option value="Islam">Islam</option>
                  <option value="Kristen">Kristen</option>
                  <option value="Katolik">Katolik</option>
                  <option value="Hindu">Hindu</option>
                  <option value="Buddha">Buddha</option>
                  <option value="Konghucu">Konghucu</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500">Tempat Lahir</label>
                  <input type="text" name="tempatLahir" value={newMember.tempatLahir || ''} onChange={handleMemberChange} className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none" />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500">Tanggal Lahir</label>
                  <input type="date" name="tanggalLahir" value={newMember.tanggalLahir || ''} onChange={handleMemberChange} className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none" />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500">Pendidikan</label>
                <select name="pendidikan" value={newMember.pendidikan || ''} onChange={handleMemberChange} className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none">
                  <option value="Belum Sekolah">Belum Sekolah</option>
                  <option value="TK">TK</option>
                  <option value="SD">SD</option>
                  <option value="SLTP">SLTP</option>
                  <option value="SLTA">SLTA</option>
                  <option value="D3">D3</option>
                  <option value="S1">S1</option>
                  <option value="S2">S2</option>
                  <option value="S3">S3</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500">Pekerjaan</label>
                {memberFormType === 'Istri' ? (
                  <input type="text" name="pekerjaan" value={newMember.pekerjaan} onChange={handleMemberChange} className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none" />
                ) : (
                  <>
                    <select name="pekerjaan" value={newMember.pekerjaan} onChange={handleMemberChange} className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none">
                      <option value="Belum/Tidak Bekerja">Belum/Tidak Bekerja</option>
                      <option value="Pelajar/Mahasiswa">Pelajar/Mahasiswa</option>
                      <option value="Karyawan Swasta">Karyawan Swasta</option>
                      <option value="Pedagang">Pedagang</option>
                      <option value="Lainnya">Lainnya</option>
                    </select>
                    {newMember.pekerjaan === 'Lainnya' && (
                      <input 
                        type="text" 
                        placeholder="Sebutkan pekerjaan..." 
                        value={customPekerjaanMember}
                        onChange={(e) => setCustomPekerjaanMember(e.target.value)}
                        className="w-full px-4 py-2 mt-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 outline-none"
                      />
                    )}
                  </>
                )}
              </div>
              {memberFormType === 'Istri' ? (
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500">Status Perkawinan</label>
                  <input type="text" value="Kawin" readOnly className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm bg-slate-50" />
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500">Status Perkawinan</label>
                  <select name="statusPerkawinan" value={newMember.statusPerkawinan} onChange={handleMemberChange} className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none">
                    <option value="Belum Kawin">Belum Kawin</option>
                    <option value="Kawin">Kawin</option>
                    <option value="Cerai Hidup">Cerai Hidup</option>
                    <option value="Cerai Mati">Cerai Mati</option>
                    <option value="Janda">Janda</option>
                    <option value="Duda">Duda</option>
                  </select>
                </div>
              )}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500">Status Warga</label>
                <select name="status" value={newMember.status || 'Aktif'} onChange={handleMemberChange} className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none">
                  <option value="Aktif">Aktif</option>
                  <option value="Meninggal">Meninggal</option>
                  <option value="Pindah">Pindah</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500">WhatsApp</label>
                <input type="tel" name="noWhatsapp" value={newMember.noWhatsapp || ''} onChange={handleMemberChange} className="w-full px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none" />
              </div>
              {profile.role === 'admin' && (
                <div className="space-y-2 flex items-center gap-3 pt-2">
                  <input 
                    type="checkbox" 
                    id="isPetugasMember"
                    checked={newMember.isPetugas || false} 
                    onChange={(e) => setNewMember({...newMember, isPetugas: e.target.checked})} 
                    className="rounded border-slate-300 text-amber-600 focus:ring-amber-500" 
                  />
                  <label htmlFor="isPetugasMember" className="text-sm font-bold text-slate-700 cursor-pointer">Tunjuk Sebagai Petugas</label>
                </div>
              )}
            </div>
            <div className="p-6 border-t border-slate-100 flex justify-end gap-3">
              <button onClick={() => { setIsMemberFormOpen(false); setEditingMemberIndex(null); }} className="px-4 py-2 text-slate-600 font-medium hover:bg-slate-100 rounded-xl">Batal</button>
              <button onClick={saveMember} className="px-4 py-2 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800">
                {editingMemberIndex !== null ? 'Simpan Perubahan' : 'Simpan Anggota'}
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

export default ResidentList;
