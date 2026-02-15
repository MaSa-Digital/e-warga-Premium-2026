
import { Resident, DueRecord, Announcement, Activity, TrashSchedule, Transaction, KasGangRecord, WasteDeposit } from '../types';

const STORAGE_KEY = 'e_warga_db';

const defaultData = {
  residents: [
    {
      id: '1',
      noKK: '3201010101010101',
      kepalaKeluarga: 'Budi Santoso',
      members: [
        { nik: '3201010101010101', nama: 'Budi Santoso', peran: 'Kepala Keluarga' },
        { nik: '3201010101010102', nama: 'Siti Aminah', peran: 'Istri' },
        { nik: '3201010101010103', nama: 'Andi Santoso', peran: 'Anak' }
      ],
      noWhatsapp: '08123456789',
      alamat: 'Jl. Melati No. 5',
      blok: 'B4',
      noRumah: '12',
      gang: 'Mawar',
      statusDues: 'Lunas'
    }
  ],
  dues: [],
  announcements: [
    { id: '1', title: 'Kerja Bakti Minggu Ini', content: 'Diharapkan seluruh warga berkumpul di balai warga jam 7 pagi.', date: '2023-10-25', category: 'Kegiatan' }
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
    { id: 'rt1', date: '2023-10-01', description: 'Saldo Awal', amount: 5000000, type: 'Masuk' },
    { id: 'rt2', date: '2023-10-15', description: 'Beli Lampu Jalan', amount: 250000, type: 'Keluar' }
  ],
  kasGang: [
    { id: 'g1', gangName: 'Mawar', date: '2023-10-05', description: 'Iuran Kebersihan Gang', amount: 150000, type: 'Masuk' }
  ],
  bankSampah: [
    { id: 'bs1', residentId: '1', date: '2023-10-20', wasteType: 'Plastik', weight: 5.5, totalValue: 16500 }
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

  getActivities: (): Activity[] => sheetService.getData().activities,
  getTrashSchedule: (): TrashSchedule[] => sheetService.getData().trashSchedules,

  getKasRT: (): Transaction[] => sheetService.getData().kasRT,
  getKasGang: (): KasGangRecord[] => sheetService.getData().kasGang,
  getBankSampah: (): WasteDeposit[] => sheetService.getData().bankSampah,
};
