import * as XLSX from 'xlsx';
import { sheetService } from './sheetService';
import { Resident, DueRecord, Transaction, KasGangRecord, WasteDeposit, MudikRecord } from '../types';

export const excelService = {
  exportData: (data: any[], fileName: string, sheetName: string) => {
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    XLSX.writeFile(wb, `${fileName}_${new Date().toISOString().split('T')[0]}.xlsx`);
  },

  readExcel: async (file: File): Promise<any[]> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = e.target?.result;
          const workbook = XLSX.read(data, { type: 'binary', cellDates: true });
          const sheetName = workbook.SheetNames[0];
          const sheet = workbook.Sheets[sheetName];
          const jsonData = XLSX.utils.sheet_to_json(sheet);
          resolve(jsonData);
        } catch (error) {
          reject(error);
        }
      };
      reader.onerror = (error) => reject(error);
      reader.readAsBinaryString(file);
    });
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
          'Status Rumah': r.statusRumah,
          'Status Warga': r.status,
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
            'Status Rumah': r.statusRumah,
            'Status Warga': r.status,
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
        'Alamat': resident ? `${resident.blok}/${resident.noRumah}` : '-',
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
    return records.map(r => {
      const resident = residents.find(res => res.id === r.residentId);
      return {
        'Nama Warga': resident ? resident.kepalaKeluarga : 'Unknown',
        'Blok/No': resident ? `${resident.blok}/${resident.noRumah}` : '-',
        'Jenis Iuran': r.type,
        'Bulan': r.month,
        'Tahun': r.year,
        'Jumlah': r.amount,
        'Status': r.status,
        'Tanggal Bayar': r.date
      };
    });
  },

  formatKas: (records: Transaction[] | KasGangRecord[]) => {
    return records.map(r => ({
      'Tanggal': r.date,
      'Keterangan': r.description,
      'Tipe': r.type,
      'Kategori': r.category,
      'Jumlah': r.amount,
      'Metode Pembayaran': r.paymentMethod,
      'Gang': (r as KasGangRecord).gangName || '-'
    }));
  },

  formatBankSampah: (records: WasteDeposit[], residents: Resident[]) => {
    return records.map(r => {
      const resident = residents.find(res => res.id === r.residentId);
      return {
        'Tanggal': r.date,
        'Gang': r.gang || (resident ? resident.gang : '-'),
        'Jenis Sampah': r.wasteType,
        'Berat (kg)': r.weight,
        'Harga/kg': r.pricePerKg,
        'Total Nilai': r.totalValue,
        'Tipe Transaksi': r.transactionType,
        'Metode Pembayaran': r.paymentMethod,
        'Keterangan': r.description
      };
    });
  }
};
