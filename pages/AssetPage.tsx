import React, { useState, useEffect } from 'react';
import { sheetService } from '../services/sheetService';
import { Asset, AssetLoan, Resident } from '../types';
import { useProfile } from '../context/ProfileContext';
import AdminPasswordModal from '../components/AdminPasswordModal';
import { useAdminConfirm } from '../hooks/useAdminConfirm';

const AssetPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'list' | 'loans'>('list');
  const [ownerFilter, setOwnerFilter] = useState<'Semua' | 'RT' | 'Gang'>('Semua');
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loans, setLoans] = useState<AssetLoan[]>([]);
  const [residents, setResidents] = useState<Resident[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showLoanForm, setShowLoanForm] = useState(false);
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);
  const [editingLoan, setEditingLoan] = useState<AssetLoan | null>(null);
  const { profile } = useProfile();

  const {
    isAdminPasswordModalOpen,
    confirmAdmin,
    onConfirm,
    onClose
  } = useAdminConfirm();

  const [formData, setFormData] = useState<Omit<Asset, 'id'>>({
    name: '',
    category: 'Peralatan',
    condition: 'Baik',
    location: '',
    purchaseDate: new Date().toISOString().split('T')[0],
    purchasePrice: 0,
    quantity: 1,
    responsiblePerson: '',
    ownerType: 'RT',
    gangName: '',
    notes: ''
  });

  const [loanFormData, setLoanFormData] = useState<Omit<AssetLoan, 'id'>>({
    assetId: '',
    assetName: '',
    residentId: '',
    residentName: '',
    loanDate: new Date().toISOString().split('T')[0],
    expectedReturnDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    status: 'Dipinjam',
    purpose: '',
    quantity: 1,
    ownerType: 'RT',
    notes: ''
  });

  const [residentSearch, setResidentSearch] = useState('');
  const [showResidentSuggestions, setShowResidentSuggestions] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [assetData, loanData, residentData] = await Promise.all([
        sheetService.getAssets(),
        sheetService.getAssetLoans(),
        sheetService.getResidents()
      ]);
      setAssets(assetData);
      setLoans(loanData);
      setResidents(residentData);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingAsset) {
        await sheetService.updateAsset({ ...formData, id: editingAsset.id });
        alert('Aset berhasil diperbarui.');
      } else {
        await sheetService.addAsset({ ...formData, id: Date.now().toString() });
        alert('Aset berhasil ditambahkan.');
      }
      setShowForm(false);
      setEditingAsset(null);
      setFormData({
        name: '',
        category: 'Peralatan',
        condition: 'Baik',
        location: '',
        purchaseDate: new Date().toISOString().split('T')[0],
        purchasePrice: 0,
        quantity: 1,
        responsiblePerson: '',
        ownerType: 'RT',
        gangName: '',
        notes: ''
      });
      fetchData();
    } catch (error) {
      console.error('Error saving asset:', error);
      alert('Gagal menyimpan aset.');
    }
  };

  const handleLoanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const selectedAsset = assets.find(a => a.id === loanFormData.assetId);
      const selectedResident = residents.find(r => r.id === loanFormData.residentId);
      
      const finalLoanData = {
        ...loanFormData,
        assetName: selectedAsset?.name || '',
        residentName: selectedResident?.nama || loanFormData.residentName,
        ownerType: selectedAsset?.ownerType || 'RT'
      };

      if (editingLoan) {
        await sheetService.updateAssetLoan({ ...finalLoanData, id: editingLoan.id });
        alert('Data peminjaman diperbarui.');
      } else {
        await sheetService.addAssetLoan({ ...finalLoanData });
        alert('Peminjaman berhasil dicatat.');
      }
      setShowLoanForm(false);
      setEditingLoan(null);
      setLoanFormData({
        assetId: '',
        assetName: '',
        residentId: '',
        residentName: '',
        loanDate: new Date().toISOString().split('T')[0],
        expectedReturnDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        status: 'Dipinjam',
        purpose: '',
        quantity: 1,
        ownerType: 'RT',
        notes: ''
      });
      setResidentSearch('');
      fetchData();
    } catch (error) {
      console.error('Error saving loan:', error);
      alert('Gagal menyimpan data peminjaman.');
    }
  };

  const handleReturn = async (loan: AssetLoan) => {
    if (window.confirm('Tandai aset ini telah dikembalikan?')) {
      try {
        await sheetService.updateAssetLoan({
          ...loan,
          status: 'Dikembalikan',
          actualReturnDate: new Date().toISOString().split('T')[0]
        });
        fetchData();
      } catch (error) {
        console.error('Error returning asset:', error);
      }
    }
  };

  const handleEdit = (asset: Asset) => {
    setEditingAsset(asset);
    setFormData({
      name: asset.name,
      category: asset.category,
      condition: asset.condition,
      location: asset.location,
      purchaseDate: asset.purchaseDate,
      purchasePrice: asset.purchasePrice,
      quantity: asset.quantity || 1,
      responsiblePerson: asset.responsiblePerson,
      ownerType: asset.ownerType || 'RT',
      gangName: asset.gangName || '',
      notes: asset.notes || ''
    });
    setShowForm(true);
  };

  const handleEditLoan = (loan: AssetLoan) => {
    setEditingLoan(loan);
    setLoanFormData({
      assetId: loan.assetId,
      assetName: loan.assetName,
      residentId: loan.residentId,
      residentName: loan.residentName,
      loanDate: loan.loanDate,
      expectedReturnDate: loan.expectedReturnDate,
      status: loan.status,
      purpose: loan.purpose,
      quantity: loan.quantity || 1,
      ownerType: loan.ownerType || 'RT',
      notes: loan.notes || ''
    });
    setResidentSearch(loan.residentName);
    setShowLoanForm(true);
  };

  const handleDelete = async (id: string) => {
    confirmAdmin(async () => {
      try {
        await sheetService.deleteAsset(id);
        fetchData();
      } catch (error) {
        console.error('Error deleting asset:', error);
      }
    });
  };

  const handleDeleteLoan = async (id: string) => {
    confirmAdmin(async () => {
      try {
        await sheetService.deleteAssetLoan(id);
        fetchData();
      } catch (error) {
        console.error('Error deleting loan:', error);
      }
    });
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(value);
  };

  const parseCurrency = (value: string) => {
    return Number(value.replace(/[^0-9]/g, ''));
  };

  const formatInputCurrency = (value: number) => {
    if (!value) return '';
    return new Intl.NumberFormat('id-ID').format(value);
  };

  const filteredAssets = assets.filter(a => ownerFilter === 'Semua' || a.ownerType === ownerFilter);
  const filteredLoans = loans.filter(l => ownerFilter === 'Semua' || l.ownerType === ownerFilter);

  const stats = {
    total: filteredAssets.reduce((sum, a) => sum + (a.quantity || 1), 0),
    totalValue: filteredAssets.reduce((sum, a) => sum + ((a.purchasePrice || 0) * (a.quantity || 1)), 0),
    good: filteredAssets.filter(a => a.condition === 'Baik').reduce((sum, a) => sum + (a.quantity || 1), 0),
    damaged: filteredAssets.filter(a => a.condition.includes('Rusak')).reduce((sum, a) => sum + (a.quantity || 1), 0),
    activeLoans: filteredLoans.filter(l => l.status === 'Dipinjam').reduce((sum, l) => sum + (l.quantity || 1), 0)
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-slate-900"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Manajemen Aset RT & Gang</h1>
          <p className="text-slate-500 text-sm">Pendataan dan pemantauan inventaris lingkungan.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={ownerFilter}
            onChange={(e) => setOwnerFilter(e.target.value as any)}
            className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-bold outline-none focus:border-slate-900 transition-all shadow-sm"
          >
            <option value="Semua">Semua Aset</option>
            <option value="RT">Aset RT</option>
            <option value="Gang">Aset Gang</option>
          </select>
          {profile.role !== 'warga' && activeTab === 'list' && (
            <button
              onClick={() => {
                setShowForm(!showForm);
                if (showForm) setEditingAsset(null);
              }}
              className="px-4 py-2 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-all flex items-center gap-2"
            >
              {showForm ? 'Batal' : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Tambah Aset
                </>
              )}
            </button>
          )}
          {profile.role !== 'warga' && activeTab === 'loans' && (
            <button
              onClick={() => {
                setShowLoanForm(!showLoanForm);
                if (showLoanForm) {
                  setEditingLoan(null);
                  setResidentSearch('');
                }
              }}
              className="px-4 py-2 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-all flex items-center gap-2"
            >
              {showLoanForm ? 'Batal' : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Catat Peminjaman
                </>
              )}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Total Aset</div>
          <div className="text-2xl font-bold text-slate-900">{stats.total}</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Nilai Investasi</div>
          <div className="text-2xl font-bold text-emerald-600">{formatCurrency(stats.totalValue)}</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Kondisi Baik</div>
          <div className="text-2xl font-bold text-blue-600">{stats.good}</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Perlu Perbaikan</div>
          <div className="text-2xl font-bold text-amber-600">{stats.damaged}</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Sedang Dipinjam</div>
          <div className="text-2xl font-bold text-rose-600">{stats.activeLoans}</div>
        </div>
      </div>

      <div className="flex border-b border-slate-200">
        <button
          onClick={() => setActiveTab('list')}
          className={`px-6 py-3 text-sm font-bold transition-all border-b-2 ${
            activeTab === 'list' ? 'border-slate-900 text-slate-900' : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          Daftar Aset
        </button>
        <button
          onClick={() => setActiveTab('loans')}
          className={`px-6 py-3 text-sm font-bold transition-all border-b-2 ${
            activeTab === 'loans' ? 'border-slate-900 text-slate-900' : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          Peminjaman
        </button>
      </div>

      {activeTab === 'list' ? (
        <>
          {showForm && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm animate-in fade-in slide-in-from-top-4 duration-300">
              <h2 className="text-lg font-bold text-slate-900 mb-4">{editingAsset ? 'Edit Aset' : 'Input Aset Baru'}</h2>
              <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Nama Aset</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:border-slate-900 transition-all"
                    placeholder="Contoh: Tenda RT"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Kepemilikan</label>
                  <select
                    required
                    value={formData.ownerType}
                    onChange={(e) => setFormData({ ...formData, ownerType: e.target.value as any })}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:border-slate-900 transition-all"
                  >
                    <option value="RT">Aset RT</option>
                    <option value="Gang">Aset Gang</option>
                  </select>
                </div>
                {formData.ownerType === 'Gang' && (
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Nama Gang</label>
                    <input
                      type="text"
                      required
                      value={formData.gangName}
                      onChange={(e) => setFormData({ ...formData, gangName: e.target.value })}
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:border-slate-900 transition-all"
                      placeholder="Contoh: Gang Mawar"
                    />
                  </div>
                )}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Kategori</label>
                  <select
                    required
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:border-slate-900 transition-all"
                  >
                    <option value="Elektronik">Elektronik</option>
                    <option value="Peralatan">Peralatan</option>
                    <option value="Infrastruktur">Infrastruktur</option>
                    <option value="Mabel">Mabel</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Kondisi</label>
                  <select
                    required
                    value={formData.condition}
                    onChange={(e) => setFormData({ ...formData, condition: e.target.value as any })}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:border-slate-900 transition-all"
                  >
                    <option value="Baik">Baik</option>
                    <option value="Rusak Ringan">Rusak Ringan</option>
                    <option value="Rusak Berat">Rusak Berat</option>
                    <option value="Hilang">Hilang</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Lokasi Penyimpanan</label>
                  <input
                    type="text"
                    required
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:border-slate-900 transition-all"
                    placeholder="Contoh: Gudang RT"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Tanggal Perolehan</label>
                  <input
                    type="date"
                    required
                    value={formData.purchaseDate}
                    onChange={(e) => setFormData({ ...formData, purchaseDate: e.target.value })}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:border-slate-900 transition-all"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Harga Perolehan (Rp)</label>
                  <input
                    type="text"
                    required
                    value={formatInputCurrency(formData.purchasePrice)}
                    onChange={(e) => setFormData({ ...formData, purchasePrice: parseCurrency(e.target.value) })}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:border-slate-900 transition-all"
                    placeholder="0"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Jumlah (Qty)</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: Number(e.target.value) })}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:border-slate-900 transition-all"
                    placeholder="1"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Penanggung Jawab</label>
                  <input
                    type="text"
                    required
                    value={formData.responsiblePerson}
                    onChange={(e) => setFormData({ ...formData, responsiblePerson: e.target.value })}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:border-slate-900 transition-all"
                    placeholder="Nama pengurus"
                  />
                </div>
                <div className="space-y-1 md:col-span-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Catatan</label>
                  <textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:border-slate-900 transition-all h-20"
                    placeholder="..."
                  />
                </div>
                <div className="md:col-span-2 pt-2">
                  <button
                    type="submit"
                    className="w-full py-3 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/20"
                  >
                    {editingAsset ? 'Simpan Perubahan' : 'Simpan Aset'}
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Aset</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Qty</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Kondisi</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Lokasi</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Tgl Perolehan</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Harga</th>
                    {profile.role !== 'warga' && <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAssets.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-slate-400 italic">Belum ada data aset.</td>
                    </tr>
                  ) : (
                    filteredAssets.map((asset) => (
                      <tr key={asset.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div className={`w-2 h-2 rounded-full ${asset.ownerType === 'RT' ? 'bg-blue-500' : 'bg-purple-500'}`} title={asset.ownerType === 'RT' ? 'Aset RT' : `Aset Gang ${asset.gangName}`}></div>
                            <div className="text-sm font-bold text-slate-900">{asset.name}</div>
                          </div>
                          <div className="text-[10px] text-slate-400 uppercase tracking-wider">
                            {asset.category} • {asset.ownerType === 'Gang' ? `Gang ${asset.gangName}` : 'RT'}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-600">
                          {asset.quantity || 1}
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase ${
                            asset.condition === 'Baik' ? 'bg-emerald-100 text-emerald-700' :
                            asset.condition === 'Rusak Ringan' ? 'bg-amber-100 text-amber-700' :
                            asset.condition === 'Rusak Berat' ? 'bg-rose-100 text-rose-700' :
                            'bg-slate-900 text-white'
                          }`}>
                            {asset.condition}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm text-slate-600">{asset.location}</div>
                          <div className="text-[10px] text-slate-400">PJ: {asset.responsiblePerson}</div>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-600">
                          {new Date(asset.purchaseDate).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </td>
                        <td className="px-6 py-4 text-sm font-bold text-slate-900">
                          {formatCurrency(asset.purchasePrice)}
                        </td>
                        {profile.role !== 'warga' && (
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => handleEdit(asset)}
                                className="p-2 text-slate-400 hover:text-blue-600 transition-colors"
                                title="Edit"
                              >
                                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                </svg>
                              </button>
                              {profile.role === 'admin' && (
                                <button
                                  onClick={() => handleDelete(asset.id)}
                                  className="p-2 text-slate-400 hover:text-rose-600 transition-colors"
                                  title="Hapus"
                                >
                                  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                  </svg>
                                </button>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <>
          {showLoanForm && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm animate-in fade-in slide-in-from-top-4 duration-300">
              <h2 className="text-lg font-bold text-slate-900 mb-4">{editingLoan ? 'Edit Peminjaman' : 'Catat Peminjaman Baru'}</h2>
              <form onSubmit={handleLoanSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Aset yang Dipinjam</label>
                  <select
                    required
                    value={loanFormData.assetId}
                    onChange={(e) => setLoanFormData({ ...loanFormData, assetId: e.target.value })}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:border-slate-900 transition-all"
                  >
                    <option value="">Pilih Aset</option>
                    {filteredAssets.filter(a => a.condition === 'Baik').map(a => (
                      <option key={a.id} value={a.id}>
                        [{a.ownerType}] {a.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1 relative">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Peminjam (Warga)</label>
                  <input
                    type="text"
                    required
                    value={residentSearch}
                    onChange={(e) => {
                      setResidentSearch(e.target.value);
                      setLoanFormData({ ...loanFormData, residentName: e.target.value, residentId: '' });
                      setShowResidentSuggestions(true);
                      
                      // Check if exact match exists
                      const match = residents.find(r => r.nama.toLowerCase() === e.target.value.toLowerCase());
                      if (match) {
                        setLoanFormData({ ...loanFormData, residentId: match.id, residentName: match.nama });
                      }
                    }}
                    onFocus={() => setShowResidentSuggestions(true)}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:border-slate-900 transition-all"
                    placeholder="Ketik nama warga..."
                  />
                  {showResidentSuggestions && residentSearch && (
                    <div className="absolute z-10 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
                      {residents
                        .filter(r => r.nama.toLowerCase().includes(residentSearch.toLowerCase()))
                        .map(r => (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => {
                              setLoanFormData({ ...loanFormData, residentId: r.id, residentName: r.nama });
                              setResidentSearch(r.nama);
                              setShowResidentSuggestions(false);
                            }}
                            className="w-full px-4 py-2 text-left text-sm hover:bg-slate-50 transition-colors border-b border-slate-50 last:border-0"
                          >
                            <div className="font-bold text-slate-900">{r.nama}</div>
                            <div className="text-[10px] text-slate-400">{r.alamat}</div>
                          </button>
                        ))}
                      <button
                        type="button"
                        onClick={() => setShowResidentSuggestions(false)}
                        className="w-full px-4 py-1 text-[10px] text-slate-400 bg-slate-50 hover:text-slate-600"
                      >
                        Tutup
                      </button>
                    </div>
                  )}
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Jumlah Pinjam (Qty)</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={loanFormData.quantity}
                    onChange={(e) => setLoanFormData({ ...loanFormData, quantity: Number(e.target.value) })}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:border-slate-900 transition-all"
                    placeholder="1"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Tanggal Pinjam</label>
                  <input
                    type="date"
                    required
                    value={loanFormData.loanDate}
                    onChange={(e) => setLoanFormData({ ...loanFormData, loanDate: e.target.value })}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:border-slate-900 transition-all"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Estimasi Kembali</label>
                  <input
                    type="date"
                    required
                    value={loanFormData.expectedReturnDate}
                    onChange={(e) => setLoanFormData({ ...loanFormData, expectedReturnDate: e.target.value })}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:border-slate-900 transition-all"
                  />
                </div>
                <div className="space-y-1 md:col-span-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Keperluan</label>
                  <input
                    type="text"
                    required
                    value={loanFormData.purpose}
                    onChange={(e) => setLoanFormData({ ...loanFormData, purpose: e.target.value })}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:border-slate-900 transition-all"
                    placeholder="Contoh: Acara Hajatan"
                  />
                </div>
                <div className="space-y-1 md:col-span-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Catatan Tambahan</label>
                  <textarea
                    value={loanFormData.notes}
                    onChange={(e) => setLoanFormData({ ...loanFormData, notes: e.target.value })}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:border-slate-900 transition-all h-20"
                    placeholder="..."
                  />
                </div>
                <div className="md:col-span-2 pt-2">
                  <button
                    type="submit"
                    className="w-full py-3 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/20"
                  >
                    {editingLoan ? 'Simpan Perubahan' : 'Catat Peminjaman'}
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Aset & Peminjam</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Qty</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Tgl Pinjam</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Estimasi Kembali</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredLoans.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-slate-400 italic">Belum ada riwayat peminjaman.</td>
                    </tr>
                  ) : (
                    filteredLoans.map((loan) => (
                      <tr key={loan.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="text-sm font-bold text-slate-900">
                            <span className={`mr-2 text-[10px] px-1.5 py-0.5 rounded border ${loan.ownerType === 'RT' ? 'border-blue-200 text-blue-600 bg-blue-50' : 'border-purple-200 text-purple-600 bg-purple-50'}`}>
                              {loan.ownerType}
                            </span>
                            {loan.assetName}
                          </div>
                          <div className="text-[10px] text-slate-400 uppercase tracking-wider">Peminjam: {loan.residentName}</div>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-600">
                          {loan.quantity || 1}
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase ${
                            loan.status === 'Dipinjam' ? 'bg-amber-100 text-amber-700' :
                            loan.status === 'Dikembalikan' ? 'bg-emerald-100 text-emerald-700' :
                            'bg-rose-100 text-rose-700'
                          }`}>
                            {loan.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-600">
                          {new Date(loan.loanDate).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-600">
                          {new Date(loan.expectedReturnDate).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}
                          {loan.actualReturnDate && (
                            <div className="text-[10px] text-emerald-600">Kembali: {new Date(loan.actualReturnDate).toLocaleDateString('id-ID')}</div>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            {loan.status === 'Dipinjam' && (
                              <button
                                onClick={() => handleReturn(loan)}
                                className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                                title="Kembalikan"
                              >
                                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                              </button>
                            )}
                            {profile.role !== 'warga' && (
                              <>
                                <button
                                  onClick={() => handleEditLoan(loan)}
                                  className="p-2 text-slate-400 hover:text-blue-600 transition-colors"
                                  title="Edit"
                                >
                                  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                  </svg>
                                </button>
                                {profile.role === 'admin' && (
                                  <button
                                    onClick={() => handleDeleteLoan(loan.id)}
                                    className="p-2 text-slate-400 hover:text-rose-600 transition-colors"
                                    title="Hapus"
                                  >
                                    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                    </svg>
                                  </button>
                                )}
                              </>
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
        </>
      )}
      <AdminPasswordModal 
        isOpen={isAdminPasswordModalOpen}
        onClose={onClose}
        onConfirm={onConfirm}
      />
    </div>
  );
};

export default AssetPage;
