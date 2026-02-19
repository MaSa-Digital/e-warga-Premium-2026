
import { Resident, DueRecord, Announcement, Activity, TrashSchedule, Transaction, KasGangRecord, WasteDeposit, GarbageSchedule } from '../types';

const STORAGE_KEY = 'e_warga_db';

const defaultData = {
  residents: [
    {
      id: '1',
      noKK: '3201010101010101',
      statusKK: 'Sukaraya',
      statusRumah: 'Milik Sendiri',
      alamat: 'Jl. Melati No. 5',
      blok: 'B4',
      noRumah: '12',
      rt: '011',
      rw: '008',
      kelurahan: 'Sukaraya',
      kecamatan: 'Karang Bahagia',
      kota: 'Bekasi',
      provinsi: 'Jawa Barat',
      gang: 'Mawar',
      kepalaKeluarga: 'Budi Santoso',
      members: [
        { 
          nik: '3201010101010101', 
          nama: 'Budi Santoso', 
          peran: 'Kepala Keluarga',
          jenisKelamin: 'Laki-Laki',
          agama: 'Islam',
          tempatLahir: 'Bekasi',
          tanggalLahir: '1980-01-01',
          pendidikan: 'S1',
          pekerjaan: 'Karyawan Swasta',
          statusPerkawinan: 'Kawin',
          noWhatsapp: '08123456789'
        },
        { 
          nik: '3201010101010102', 
          nama: 'Siti Aminah', 
          peran: 'Istri',
          jenisKelamin: 'Perempuan',
          agama: 'Islam',
          tempatLahir: 'Bekasi',
          tanggalLahir: '1982-05-15',
          pendidikan: 'D3',
          pekerjaan: 'Ibu Rumah Tangga',
          statusPerkawinan: 'Kawin',
          noWhatsapp: '08123456788'
        },
        { 
          nik: '3201010101010103', 
          nama: 'Andi Santoso', 
          peran: 'Anak',
          jenisKelamin: 'Laki-Laki',
          agama: 'Islam',
          tempatLahir: 'Bekasi',
          tanggalLahir: '2010-08-20',
          pendidikan: 'SD',
          pekerjaan: 'Pelajar',
          statusPerkawinan: 'Belum Kawin',
          noWhatsapp: '-'
        }
      ],
      noWhatsapp: '08123456789',
      statusDues: 'Lunas'
    }
  ],
  dues: [],
  announcements: [
    { id: '1', title: 'Kerja Bakti Minggu Ini', content: 'Diharapkan seluruh warga berkumpul di balai warga jam 7 pagi.', date: '2023-10-25', category: 'Kegiatan', showOnDashboard: true }
  ],
  activities: [
    { id: '1', name: 'Arisan Bulanan', date: '2023-11-05', time: '19:00', location: 'Rumah Pak RT', description: 'Arisan rutin dan pembahasan iuran keamanan.' }
  ],
  trashSchedules: [
    { day: 'Senin', type: 'Organik', time: '08:00' },
    { day: 'Kamis', type: 'Anorganik', time: '08:00' },
    { day: 'Sabtu', type: 'Residu', time: '09:00' }
  ],
  kasRT: [
    { id: 'rt1', date: '2023-10-01', description: 'Saldo Awal', amount: 5000000, type: 'Masuk', category: 'Kas', paymentMethod: 'Tunai' },
    { id: 'rt2', date: '2023-10-15', description: 'Beli Lampu Jalan', amount: 250000, type: 'Keluar', category: 'Lainnya', paymentMethod: 'Tunai', unitPrice: 250000, quantity: 1 }
  ],
  kasGang: [
    { id: 'g1', gangName: 'Mawar', date: '2023-10-05', description: 'Iuran Kebersihan Gang', amount: 150000, type: 'Masuk', category: 'Kas', paymentMethod: 'Tunai' }
  ],
  bankSampah: [
    { 
      id: 'bs1', 
      residentId: '1', 
      date: '2023-10-20', 
      transactionType: 'Pemasukan',
      paymentMethod: 'Tunai',
      wasteType: 'Plastik', 
      description: 'Setor botol plastik',
      weight: 5.5, 
      pricePerKg: 3000,
      totalValue: 16500 
    }
  ],
  garbageSchedules: [
    { id: 'gs1', date: '2023-10-26', time: '08:00', gang: ['Gang 1'], notes: 'Mobil sampah datang tepat waktu' }
  ]
};

export const sheetService = {
  getData: () => {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : defaultData;
  },

  saveData: (data: any) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  },

  getResidents: (): Resident[] => sheetService.getData().residents,
  addResident: (resident: Resident) => {
    const data = sheetService.getData();
    data.residents.push(resident);
    sheetService.saveData(data);
  },

  getDues: (): DueRecord[] => sheetService.getData().dues,
  addDue: (due: DueRecord) => {
    const data = sheetService.getData();
    data.dues.push(due);
    sheetService.saveData(data);
  },

  getAnnouncements: (): Announcement[] => sheetService.getData().announcements,
  addAnnouncement: (ann: Announcement) => {
    const data = sheetService.getData();
    data.announcements.unshift(ann);
    sheetService.saveData(data);
  },
  updateAnnouncement: (updatedAnn: Announcement) => {
    const data = sheetService.getData();
    const index = data.announcements.findIndex((a: Announcement) => a.id === updatedAnn.id);
    if (index !== -1) {
      data.announcements[index] = updatedAnn;
      sheetService.saveData(data);
    }
  },

  getActivities: (): Activity[] => sheetService.getData().activities,
  addActivity: (activity: Activity) => {
    const data = sheetService.getData();
    data.activities.unshift(activity);
    sheetService.saveData(data);
  },
  getTrashSchedule: (): TrashSchedule[] => sheetService.getData().trashSchedules,

  getKasRT: (): Transaction[] => sheetService.getData().kasRT,
  addKasRT: (transaction: Transaction) => {
    const data = sheetService.getData();
    data.kasRT.unshift(transaction);
    sheetService.saveData(data);
  },
  updateKasRT: (updatedTransaction: Transaction) => {
    const data = sheetService.getData();
    const index = data.kasRT.findIndex((t: Transaction) => t.id === updatedTransaction.id);
    if (index !== -1) {
      data.kasRT[index] = updatedTransaction;
      sheetService.saveData(data);
    }
  },
  deleteKasRT: (id: string) => {
    const data = sheetService.getData();
    data.kasRT = data.kasRT.filter((t: Transaction) => t.id !== id);
    sheetService.saveData(data);
  },

  getKasGang: (): KasGangRecord[] => sheetService.getData().kasGang,
  getBankSampah: (): WasteDeposit[] => sheetService.getData().bankSampah,
  addBankSampah: (deposit: WasteDeposit) => {
    const data = sheetService.getData();
    data.bankSampah.unshift(deposit);
    sheetService.saveData(data);
  },
  updateBankSampah: (updatedDeposit: WasteDeposit) => {
    const data = sheetService.getData();
    const index = data.bankSampah.findIndex((d: WasteDeposit) => d.id === updatedDeposit.id);
    if (index !== -1) {
      data.bankSampah[index] = updatedDeposit;
      sheetService.saveData(data);
    }
  },
  deleteBankSampah: (id: string) => {
    const data = sheetService.getData();
    data.bankSampah = data.bankSampah.filter((d: WasteDeposit) => d.id !== id);
    sheetService.saveData(data);
  },

  getGarbageSchedules: (): GarbageSchedule[] => sheetService.getData().garbageSchedules || [],
  addGarbageSchedule: (schedule: GarbageSchedule) => {
    const data = sheetService.getData();
    if (!data.garbageSchedules) data.garbageSchedules = [];
    data.garbageSchedules.unshift(schedule);
    sheetService.saveData(data);
  },
  updateGarbageSchedule: (updatedSchedule: GarbageSchedule) => {
    const data = sheetService.getData();
    if (!data.garbageSchedules) return;
    const index = data.garbageSchedules.findIndex((s: GarbageSchedule) => s.id === updatedSchedule.id);
    if (index !== -1) {
      data.garbageSchedules[index] = updatedSchedule;
      sheetService.saveData(data);
    }
  },
  deleteGarbageSchedule: (id: string) => {
    const data = sheetService.getData();
    if (!data.garbageSchedules) return;
    data.garbageSchedules = data.garbageSchedules.filter((s: GarbageSchedule) => s.id !== id);
    sheetService.saveData(data);
  },
};
