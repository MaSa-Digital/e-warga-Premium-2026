import React, { useState, useEffect, useRef } from 'react';
import { Download, Upload, Filter, FileText } from 'lucide-react';
import { sheetService } from '../services/sheetService';
import { excelService } from '../services/excelService';
import { Resident, MudikRecord, DueRecord, Transaction, KasGangRecord, WasteDeposit } from '../types';

const ImportExportPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'warga' | 'mudik' | 'iuran' | 'kas-rt' | 'kas-gang' | 'bank-sampah'>('warga');
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Data States
  const [residents, setResidents] = useState<Resident[]>([]);
  const [mudikData, setMudikData] = useState<MudikRecord[]>([]);
  const [duesData, setDuesData] = useState<DueRecord[]>([]);
  const [kasRTData, setKasRTData] = useState<Transaction[]>([]);
  const [kasGangData, setKasGangData] = useState<KasGangRecord[]>([]);
  const [bankSampahData, setBankSampahData] = useState<WasteDeposit[]>([]);

  // Filter States
  const [filterBlok, setFilterBlok] = useState('');
  const [filterGang, setFilterGang] = useState('');
  const [filterMonth, setFilterMonth] = useState('');
  const [filterYear, setFilterYear] = useState('');

  const gangs = ['Gang 1', 'Gang 2', 'Gang 3', 'Gang 4', 'Gang Li', 'Gang Li Rusa'];
  const bloks = ['A', 'B', 'C', 'D', 'E', 'F'];
  const months = [
    { value: '1', label: 'Januari' },
    { value: '2', label: 'Februari' },
    { value: '3', label: 'Maret' },
    { value: '4', label: 'April' },
    { value: '5', label: 'Mei' },
    { value: '6', label: 'Juni' },
    { value: '7', label: 'Juli' },
    { value: '8', label: 'Agustus' },
    { value: '9', label: 'September' },
    { value: '10', label: 'Oktober' },
    { value: '11', label: 'November' },
    { value: '12', label: 'Desember' }
  ];
  const years = Array.from({ length: 5 }, (_, i) => (new Date().getFullYear() - 2 + i).toString());

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const [res, mudik, dues, rt, gang, sampah] = await Promise.all([
        sheetService.getResidents(),
        sheetService.getMudikRecords(),
        sheetService.getDues(),
        sheetService.getKasRT(),
        sheetService.getKasGang(),
        sheetService.getBankSampah()
      ]);
      setResidents(res);
      setMudikData(mudik);
      setDuesData(dues);
      setKasRTData(rt);
      setKasGangData(gang);
      setBankSampahData(sampah);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getFilteredData = () => {
    switch (activeTab) {
      case 'warga':
        return residents.filter(r => {
          const matchBlok = filterBlok ? r.blok === filterBlok : true;
          const matchGang = filterGang ? r.gang === filterGang : true;
          return matchBlok && matchGang;
        });
      case 'mudik':
        return mudikData.filter(m => {
          const date = new Date(m.startDate);
          const matchMonth = filterMonth ? (date.getMonth() + 1).toString() === filterMonth : true;
          const matchYear = filterYear ? date.getFullYear().toString() === filterYear : true;
          return matchMonth && matchYear;
        });
      case 'iuran':
        return duesData.filter(d => {
          const matchMonth = filterMonth ? d.month.toString() === filterMonth : true;
          const matchYear = filterYear ? d.year.toString() === filterYear : true;
          return matchMonth && matchYear;
        });
      case 'kas-rt':
        return kasRTData.filter(t => {
          const date = new Date(t.date);
          const matchMonth = filterMonth ? (date.getMonth() + 1).toString() === filterMonth : true;
          const matchYear = filterYear ? date.getFullYear().toString() === filterYear : true;
          return matchMonth && matchYear;
        });
      case 'kas-gang':
        return kasGangData.filter(k => {
          const date = new Date(k.date);
          const matchMonth = filterMonth ? (date.getMonth() + 1).toString() === filterMonth : true;
          const matchYear = filterYear ? date.getFullYear().toString() === filterYear : true;
          const matchGang = filterGang ? k.gangName === filterGang : true;
          return matchMonth && matchYear && matchGang;
        });
      case 'bank-sampah':
        return bankSampahData.filter(b => {
          const date = new Date(b.date);
          const matchMonth = filterMonth ? (date.getMonth() + 1).toString() === filterMonth : true;
          const matchYear = filterYear ? date.getFullYear().toString() === filterYear : true;
          const matchGang = filterGang ? b.gang === filterGang : true;
          return matchMonth && matchYear && matchGang;
        });
      default:
        return [];
    }
  };

  const handleExport = () => {
    const data = getFilteredData();
    let formattedData: any[] = [];
    let fileName = '';

    switch (activeTab) {
      case 'warga':
        formattedData = excelService.formatResidents(data as Resident[]);
        fileName = 'Data_Warga';
        break;
      case 'mudik':
        formattedData = excelService.formatMudik(data as MudikRecord[], residents);
        fileName = 'Data_Mudik';
        break;
      case 'iuran':
        formattedData = excelService.formatDues(data as DueRecord[], residents);
        fileName = 'Data_Iuran';
        break;
      case 'kas-rt':
        formattedData = excelService.formatKas(data as Transaction[]);
        fileName = 'Laporan_Kas_RT';
        break;
      case 'kas-gang':
        formattedData = excelService.formatKas(data as KasGangRecord[]);
        fileName = 'Laporan_Kas_Gang';
        break;
      case 'bank-sampah':
        formattedData = excelService.formatBankSampah(data as WasteDeposit[], residents);
        fileName = 'Laporan_Bank_Sampah';
        break;
    }

    excelService.exportData(formattedData, fileName, activeTab.toUpperCase());
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    try {
      const data = await excelService.readExcel(file);
      
      // Implementation for all categories
      if (activeTab === 'warga') {
        const groupedData: { [key: string]: any } = {};
        data.forEach((row: any) => {
          const noKK = row['No KK'];
          if (!groupedData[noKK]) {
            groupedData[noKK] = {
              noKK: String(noKK),
              statusKK: 'Sukaraya',
              statusRumah: row['Status Rumah'] || 'Milik Sendiri',
              alamat: row['Alamat'] || '',
              blok: String(row['Blok'] || ''),
              noRumah: String(row['No Rumah'] || ''),
              rt: String(row['RT'] || '011'),
              rw: String(row['RW'] || '008'),
              kelurahan: 'Sukaraya',
              kecamatan: 'Karang Bahagia',
              kota: 'Bekasi',
              provinsi: 'Jawa Barat',
              gang: row['Gang'] || 'Gang 1',
              status: row['Status Warga'] || 'Aktif',
              members: []
            };
          }
          if (row['Nama']) {
             groupedData[noKK].members.push({
              nik: String(row['NIK'] || ''),
              nama: row['Nama'],
              peran: row['Peran'] || 'Anggota',
              jenisKelamin: row['Jenis Kelamin'] || 'Laki-Laki',
              agama: row['Agama'] || 'Islam',
              tempatLahir: row['Tempat Lahir'] || '',
              tanggalLahir: row['Tanggal Lahir'] ? new Date(row['Tanggal Lahir']).toISOString().split('T')[0] : '',
              pendidikan: row['Pendidikan'] || 'SLTA',
              pekerjaan: row['Pekerjaan'] || 'Lainnya',
              statusPerkawinan: row['Status Perkawinan'] || 'Kawin',
              noWhatsapp: String(row['WhatsApp'] || '')
            });
          }
        });

        const residentsToAdd: Resident[] = [];
        for (const group of Object.values(groupedData)) {
           const head = group.members.find((m: any) => m.peran === 'Kepala Keluarga') || group.members[0];
           const resident: Resident = {
             id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
             ...group,
             kepalaKeluarga: head?.nama || 'Unknown',
             noWhatsapp: head?.noWhatsapp || ''
           };
           residentsToAdd.push(resident);
        }
        await sheetService.bulkAddToCollection('residents', residentsToAdd);
        alert('Data warga berhasil diimpor!');
      } else if (activeTab === 'mudik') {
        const records: MudikRecord[] = [];
        for (const row of data) {
          const residentName = row['Nama Warga'] || row['Nama_Warga'] || row['nama_warga'] || '';
          const resident = residents.find(r => r.kepalaKeluarga.toLowerCase() === String(residentName).toLowerCase());
          const record: MudikRecord = {
            id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
            residentId: resident?.id || '',
            residentName: residentName,
            destination: row['Tujuan'] || row['tujuan'] || '',
            startDate: (row['Tanggal Berangkat'] || row['Tanggal_Berangkat'] || row['tanggal_berangkat']) ? new Date(row['Tanggal Berangkat'] || row['Tanggal_Berangkat'] || row['tanggal_berangkat']).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
            endDate: (row['Tanggal Kembali'] || row['Tanggal_Kembali'] || row['tanggal_kembali']) ? new Date(row['Tanggal Kembali'] || row['Tanggal_Kembali'] || row['tanggal_kembali']).toISOString().split('T')[0] : '',
            emergencyContact: String(row['Kontak Darurat'] || row['Kontak_Darurat'] || row['kontak_darurat'] || ''),
            status: (row['Status'] === 'Berangkat' || row['Status'] === 'Kembali' || row['status'] === 'Berangkat' || row['status'] === 'Kembali') ? (row['Status'] || row['status']) : 'Berangkat',
            notes: row['Catatan'] || row['catatan'] || ''
          };
          records.push(record);
        }
        await sheetService.bulkAddToCollection('mudik', records);
        alert('Data mudik berhasil diimpor!');
      } else if (activeTab === 'iuran') {
        const records: DueRecord[] = [];
        for (const row of data) {
          const residentName = row['Nama Warga'] || row['Nama_Warga'] || row['nama_warga'] || '';
          const resident = residents.find(r => r.kepalaKeluarga.toLowerCase() === String(residentName).toLowerCase());
          if (!resident) continue;
          const record: DueRecord = {
            id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
            residentId: resident.id,
            type: (row['Jenis Iuran'] === 'Bulanan' || row['Jenis Iuran'] === 'Gang' || row['Jenis Iuran'] === 'Sampah' || row['Jenis_Iuran'] === 'Bulanan' || row['Jenis_Iuran'] === 'Gang' || row['Jenis_Iuran'] === 'Sampah') ? (row['Jenis Iuran'] || row['Jenis_Iuran']) : 'Bulanan',
            month: Number(row['Bulan'] || row['bulan']) || (new Date().getMonth() + 1),
            year: Number(row['Tahun'] || row['tahun']) || new Date().getFullYear(),
            amount: Number(row['Jumlah'] || row['jumlah']) || 0,
            status: (row['Status'] === 'Lunas' || row['status'] === 'Lunas') ? 'Lunas' : 'Belum',
            date: (row['Tanggal Bayar'] || row['Tanggal_Bayar'] || row['tanggal_bayar']) ? new Date(row['Tanggal Bayar'] || row['Tanggal_Bayar'] || row['tanggal_bayar']).toISOString().split('T')[0] : ''
          };
          records.push(record);
        }
        await sheetService.bulkAddToCollection('dues', records);
        alert('Data iuran berhasil diimpor!');
      } else if (activeTab === 'kas-rt') {
        const records: Transaction[] = [];
        for (const row of data) {
          const type = row['Jenis'] || row['jenis'] || row['Tipe'] || row['tipe'] || 'Masuk';
          const amount = Number(row['Total'] || row['total'] || row['Jumlah'] || row['jumlah'] || 0);
          const record: Transaction = {
            id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
            date: (row['Tanggal'] || row['tanggal']) ? new Date(row['Tanggal'] || row['tanggal']).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
            description: row['Keterangan'] || row['keterangan'] || '',
            type: (type === 'Keluar' || type === 'keluar' || type === 'Pengeluaran') ? 'Keluar' : 'Masuk',
            category: row['Kategori'] || row['kategori'] || 'Lainnya',
            amount: amount,
            paymentMethod: (row['Metode Pembayaran'] === 'Transfer' || row['Metode_Pembayaran'] === 'Transfer' || row['metode'] === 'Transfer' || row['Metode'] === 'Transfer') ? 'Transfer' : 'Tunai',
            quantity: Number(row['Qty'] || row['qty'] || 1),
            unitPrice: Number(row['Harga_Satuan'] || row['harga_satuan'] || amount)
          };
          records.push(record);
        }
        await sheetService.bulkAddToCollection('kasRT', records);
        alert('Data Kas RT berhasil diimpor!');
      } else if (activeTab === 'kas-gang') {
        const records: KasGangRecord[] = [];
        for (const row of data) {
          const type = row['Jenis'] || row['jenis'] || row['Tipe'] || row['tipe'] || 'Masuk';
          const amount = Number(row['Total'] || row['total'] || row['Jumlah'] || row['jumlah'] || 0);
          const record: KasGangRecord = {
            id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
            gangName: row['Gang'] || row['gang'] || 'Gang 1',
            date: (row['Tanggal'] || row['tanggal']) ? new Date(row['Tanggal'] || row['tanggal']).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
            description: row['Keterangan'] || row['keterangan'] || '',
            type: (type === 'Keluar' || type === 'keluar' || type === 'Pengeluaran') ? 'Keluar' : 'Masuk',
            category: row['Kategori'] || row['kategori'] || 'Lainnya',
            amount: amount,
            paymentMethod: (row['Metode Pembayaran'] === 'Transfer' || row['Metode_Pembayaran'] === 'Transfer' || row['metode'] === 'Transfer' || row['Metode'] === 'Transfer') ? 'Transfer' : 'Tunai',
            quantity: Number(row['Qty'] || row['qty'] || 1),
            unitPrice: Number(row['Harga_Satuan'] || row['harga_satuan'] || amount)
          };
          records.push(record);
        }
        await sheetService.bulkAddToCollection('kasGang', records);
        alert('Data Kas Gang berhasil diimpor!');
      } else if (activeTab === 'bank-sampah') {
        const records: WasteDeposit[] = [];
        for (const row of data) {
          const residentName = row['Nama Warga'] || row['Nama_Warga'] || '';
          const resident = residents.find(r => r.kepalaKeluarga.toLowerCase() === String(residentName).toLowerCase());
          
          const type = row['Tipe Transaksi'] || row['Tipe_Transaksi'] || row['Tipe'] || row['tipe'] || row['Jenis'] || row['jenis'] || 'Pemasukan';
          const total = Number(row['Total Nilai'] || row['Total_Nilai'] || row['total'] || row['Total'] || 0);

          const record: WasteDeposit = {
            id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
            residentId: resident?.id || '1',
            date: (row['Tanggal'] || row['tanggal']) ? new Date(row['Tanggal'] || row['tanggal']).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
            wasteType: row['Jenis Sampah'] || row['Jenis_Sampah'] || 'Lainnya',
            weight: Number(row['Berat (kg)'] || row['Berat_Kg'] || row['berat'] || 0),
            pricePerKg: Number(row['Harga/kg'] || row['Harga_Per_Kg'] || row['harga'] || 0),
            totalValue: total,
            transactionType: (type === 'Pengeluaran' || type === 'Keluar' || type === 'keluar') ? 'Pengeluaran' : 'Pemasukan',
            paymentMethod: (row['Metode Pembayaran'] === 'Transfer' || row['Metode_Pembayaran'] === 'Transfer' || row['Metode'] === 'Transfer' || row['metode'] === 'Transfer') ? 'Transfer' : 'Tunai',
            description: row['Keterangan'] || row['keterangan'] || '',
            gang: row['Gang'] || row['gang'] || (resident ? resident.gang : 'Gang 1')
          };
          records.push(record);
        }
        await sheetService.bulkAddToCollection('bankSampah', records);
        alert('Data Bank Sampah berhasil diimpor!');
      }
      
      await fetchAllData();
    } catch (error) {
      console.error('Import error:', error);
      alert('Gagal mengimpor data.');
    } finally {
      setLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const tabs = [
    { id: 'warga', label: 'Data Warga' },
    { id: 'mudik', label: 'Warga Mudik' },
    { id: 'iuran', label: 'Iuran Warga' },
    { id: 'kas-rt', label: 'Kas RT' },
    { id: 'kas-gang', label: 'Kas Gang' },
    { id: 'bank-sampah', label: 'Bank Sampah' }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Import / Export Data</h1>
        <p className="text-slate-500">Kelola data aplikasi melalui format Excel.</p>
      </div>

      {/* Tabs */}
      <div className="flex overflow-x-auto gap-2 pb-2">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-colors ${
              activeTab === tab.id 
                ? 'bg-slate-900 text-white shadow-md' 
                : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
        <div className="flex flex-col md:flex-row gap-6">
          
          {/* Filters */}
          <div className="w-full md:w-1/3 space-y-4">
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              <Filter className="w-4 h-4" /> Filter Data
            </h3>
            
            {activeTab === 'warga' && (
              <>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase">Blok</label>
                  <select 
                    value={filterBlok}
                    onChange={(e) => setFilterBlok(e.target.value)}
                    className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-slate-900/10"
                  >
                    <option value="">Semua Blok</option>
                    {bloks.map(b => <option key={b} value={b}>Blok {b}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase">Gang</label>
                  <select 
                    value={filterGang}
                    onChange={(e) => setFilterGang(e.target.value)}
                    className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-slate-900/10"
                  >
                    <option value="">Semua Gang</option>
                    {gangs.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
              </>
            )}

            {(activeTab === 'kas-gang' || activeTab === 'bank-sampah') && (
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase">Gang</label>
                <select 
                  value={filterGang}
                  onChange={(e) => setFilterGang(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-slate-900/10"
                >
                  <option value="">Semua Gang</option>
                  {gangs.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
            )}

            {activeTab !== 'warga' && (
              <>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase">Bulan</label>
                  <select 
                    value={filterMonth}
                    onChange={(e) => setFilterMonth(e.target.value)}
                    className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-slate-900/10"
                  >
                    <option value="">Semua Bulan</option>
                    {months.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase">Tahun</label>
                  <select 
                    value={filterYear}
                    onChange={(e) => setFilterYear(e.target.value)}
                    className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-slate-900/10"
                  >
                    <option value="">Semua Tahun</option>
                    {years.map(y => <option key={y} value={y}>{y}</option>)}
                  </select>
                </div>
              </>
            )}
          </div>

          {/* Actions */}
          <div className="w-full md:w-2/3 flex flex-col justify-center items-center p-8 bg-slate-50 rounded-xl border border-dashed border-slate-300">
            <FileText className="w-16 h-16 text-slate-300 mb-4" />
            <h3 className="text-lg font-semibold text-slate-900 mb-2">
              {tabs.find(t => t.id === activeTab)?.label}
            </h3>
            <p className="text-slate-500 text-center mb-6 max-w-sm">
              Ekspor data terpilih ke format Excel atau impor data baru dari file Excel.
            </p>
            
            <div className="flex gap-4">
              <button 
                onClick={handleExport}
                disabled={loading}
                className="flex items-center px-6 py-3 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-600/20 disabled:opacity-50"
              >
                <Download className="w-5 h-5 mr-2" />
                Export Excel
              </button>
              
              <div className="relative">
                <input 
                  type="file" 
                  ref={fileInputRef}
                  onChange={handleImport}
                  accept=".xlsx, .xls"
                  className="hidden"
                />
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  disabled={loading}
                  className="flex items-center px-6 py-3 bg-white text-slate-700 border border-slate-200 rounded-xl font-bold hover:bg-slate-50 transition-all shadow-sm disabled:opacity-50"
                >
                  <Upload className="w-5 h-5 mr-2" />
                  Import Excel
                </button>
              </div>
            </div>
            {loading && <p className="mt-4 text-sm text-slate-500 animate-pulse">Memproses data...</p>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ImportExportPage;
