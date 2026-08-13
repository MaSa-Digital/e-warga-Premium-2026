import * as XLSX from 'xlsx';
import { sheetService } from './sheetService';
import { Resident, DueRecord, Transaction, KasGangRecord, WasteDeposit, MudikRecord, SocialFundRecord, Asset, AssetLoan } from '../types';

export const excelService = {
  exportData: (data: any[], fileName: string, sheetName: string) => {
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    XLSX.writeFile(wb, `${fileName}_${new Date().toISOString().split('T')[0]}.xlsx`);
  },

  exportMultiSheet: (sheets: { data: any[], name: string }[], fileName: string) => {
    const wb = XLSX.utils.book_new();
    sheets.forEach(sheet => {
      const ws = XLSX.utils.json_to_sheet(sheet.data);
      XLSX.utils.book_append_sheet(wb, ws, sheet.name);
    });
    XLSX.writeFile(wb, `${fileName}_${new Date().toISOString().split('T')[0]}.xlsx`);
  },

  readExcel: async (file: File): Promise<any[]> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = e.target?.result;
          const workbook = XLSX.read(data, { type: 'array', cellDates: true });
          const sheetName = workbook.SheetNames[0];
          const sheet = workbook.Sheets[sheetName];
          const jsonData = XLSX.utils.sheet_to_json(sheet);
          resolve(jsonData);
        } catch (error) {
          reject(error);
        }
      };
      reader.onerror = (error) => reject(error);
      reader.readAsArrayBuffer(file);
    });
  },

  formatDate: (val: any): string => {
    if (!val) return new Date().toISOString().split('T')[0];
    
    let d: Date;
    if (val instanceof Date) {
      d = val;
    } else if (typeof val === 'number') {
      // Handle Excel serial date if it's not converted
      d = new Date(Math.round((val - 25569) * 86400 * 1000));
    } else {
      d = new Date(val);
    }

    if (isNaN(d.getTime())) return String(val);

    // Use local time instead of UTC to prevent 1-day shift
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  },

  // Specific formatters for export
  formatResidents: (residents: Resident[]) => {
    const dataToExport: any[] = [];
    residents.forEach(r => {
      // If no members, still export the house info
      if (r.members.length === 0) {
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
          'Status Individu': 'Aktif',
          'NIK': '',
          'Nama': '',
          'Peran': '',
          'Jenis Kelamin': '',
          'Agama': '',
          'Tempat Lahir': '',
          'Tanggal Lahir': '',
          'Pendidikan': '',
          'Pekerjaan': '',
          'Status Perkawinan': '',
          'WhatsApp': r.noWhatsapp
        });
      } else {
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
            'WhatsApp': m.noWhatsapp || r.noWhatsapp
          });
        });
      }
    });
    return dataToExport;
  },

  formatMudik: (records: MudikRecord[], residents: Resident[]) => {
    return records.map(r => {
      const resident = residents.find(res => res.id === r.residentId);
      return {
        'Nama Warga': r.residentName || (resident ? resident.kepalaKeluarga : 'Unknown'),
        'Alamat': r.alamat || (resident ? resident.alamat : '-'),
        'Blok': r.blok || (resident ? resident.blok : '-'),
        'No Rumah': r.noRumah || (resident ? resident.noRumah : '-'),
        'Gang': r.gang || (resident ? resident.gang : '-'),
        'Tujuan': r.destination,
        'Tanggal Berangkat': r.startDate,
        'Tanggal Kembali': r.endDate,
        'Kontak Darurat': r.emergencyContact,
        'Status': r.status,
        'Catatan': r.notes
      };
    });
  },

  formatDues: (records: DueRecord[], residents: Resident[]) => {
    const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    return records.map(r => {
      const resident = residents.find(res => res.id === r.residentId);
      return {
        'Tanggal': r.date,
        'Nama_Warga': resident ? resident.kepalaKeluarga : 'Unknown',
        'Tipe_Iuran': r.type,
        'Bulan': r.type === 'Bulanan' ? months[r.month - 1] : '-',
        'Tahun': r.year,
        'Jumlah': r.amount,
        'Status': r.status
      };
    });
  },

  formatKas: (records: Transaction[] | KasGangRecord[]) => {
    return records.map(r => {
      const isKasGang = 'gangName' in r;
      const baseRecord = {
        'Tanggal': r.date,
        'Jenis': r.type,
        'Metode': r.paymentMethod,
        'Kategori': r.category,
        'Keterangan': r.description,
        'Harga_Satuan': (r as any).unitPrice || r.amount,
        'Qty': (r as any).quantity || 1,
        'Total': r.amount,
        'Catatan': (r as any).notes || ''
      };
      
      if (isKasGang) {
        return {
          'Gang': (r as KasGangRecord).gangName,
          ...baseRecord
        };
      }
      
      return baseRecord;
    });
  },

  formatBankSampah: (records: WasteDeposit[], residents: Resident[]) => {
    // Sort records by date ascending to calculate running balance correctly
    const sortedRecords = [...records].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    let runningBalance = 0;

    const recordsWithBalance = sortedRecords.map(r => {
      if (r.transactionType === 'Pemasukan') {
        runningBalance += r.totalValue;
      } else {
        runningBalance -= r.totalValue;
      }
      return { ...r, balance: runningBalance };
    });

    // Sort back to descending for export
    recordsWithBalance.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return recordsWithBalance.map(r => {
      const resident = residents.find(res => res.id === r.residentId);
      return {
        'Tanggal': r.date,
        'Tipe': r.transactionType,
        'Metode': r.paymentMethod,
        'Jenis_Sampah': r.wasteType,
        'Keterangan': r.description,
        'Berat_Kg': r.weight,
        'Harga_Per_Kg': r.pricePerKg,
        'Total_Nilai': r.totalValue,
        'Saldo_Kas': r.balance,
        'Gang': r.gang || (resident ? resident.gang : '-')
      };
    });
  },

  formatSocialFund: (records: SocialFundRecord[]) => {
    return records.map(r => ({
      'Tanggal': r.date,
      'Nama Warga': r.residentName,
      'Blok': r.blok || '-',
      'No Rumah': r.noRumah || '-',
      'No KK': r.noKK || '-',
      'Kategori': r.category,
      'Jumlah': r.amount,
      'Keterangan': r.description,
      'Catatan': r.notes || ''
    }));
  },

  formatAssets: (records: Asset[]) => {
    return records.map(r => ({
      'Nama Aset': r.name,
      'Kategori': r.category,
      'Kondisi': r.condition,
      'Lokasi': r.location,
      'Tanggal Perolehan': r.purchaseDate,
      'Harga Perolehan': r.purchasePrice,
      'Jumlah': r.quantity,
      'Penanggung Jawab': r.responsiblePerson,
      'Kepemilikan': r.ownerType,
      'Nama Gang': r.gangName || '-',
      'Catatan': r.notes || ''
    }));
  },

  formatAssetLoans: (records: AssetLoan[]) => {
    return records.map(r => ({
      'Nama Aset': r.assetName,
      'Nama Peminjam': r.residentName,
      'Tanggal Pinjam': r.loanDate,
      'Rencana Kembali': r.expectedReturnDate,
      'Tanggal Kembali': r.actualReturnDate || '-',
      'Status': r.status,
      'Tujuan': r.purpose,
      'Jumlah': r.quantity,
      'Kepemilikan': r.ownerType,
      'Catatan': r.notes || ''
    }));
  }
};
