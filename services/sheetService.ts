
import { Client, Databases, ID, Query } from 'appwrite';
import { Resident, DueRecord, Announcement, Activity, TrashSchedule, Transaction, KasGangRecord, WasteDeposit, GarbageSchedule, Letter } from '../types';

const client = new Client();
const endpoint = import.meta.env.VITE_APPWRITE_ENDPOINT;
const projectId = import.meta.env.VITE_APPWRITE_PROJECT_ID;

if (endpoint && projectId) {
  client.setEndpoint(endpoint).setProject(projectId);
}

const databases = new Databases(client);

const DB_ID = import.meta.env.VITE_APPWRITE_DATABASE_ID;
const COLLECTIONS = {
  residents: import.meta.env.VITE_APPWRITE_RESIDENTS_COLLECTION_ID,
  dues: import.meta.env.VITE_APPWRITE_DUES_COLLECTION_ID,
  announcements: import.meta.env.VITE_APPWRITE_ANNOUNCEMENTS_COLLECTION_ID,
  activities: import.meta.env.VITE_APPWRITE_ACTIVITIES_COLLECTION_ID,
  kasRT: import.meta.env.VITE_APPWRITE_KAS_RT_COLLECTION_ID,
  kasGang: import.meta.env.VITE_APPWRITE_KAS_GANG_COLLECTION_ID,
  bankSampah: import.meta.env.VITE_APPWRITE_BANK_SAMPAH_COLLECTION_ID,
  garbageSchedules: import.meta.env.VITE_APPWRITE_GARBAGE_SCHEDULES_COLLECTION_ID,
  letters: import.meta.env.VITE_APPWRITE_LETTERS_COLLECTION_ID,
};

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
    { id: 'rt1', date: '2023-10-01', description: 'Saldo Awal', amount: 5000000, type: 'Masuk', category: 'Kas', paymentMethod: 'Tunai' }
  ],
  kasGang: [],
  bankSampah: [],
  garbageSchedules: [],
  letters: []
};

const isAppwriteConfigured = !!(endpoint && projectId && DB_ID);

export const sheetService = {
  // Helper to check if we should use Appwrite
  useAppwrite: () => isAppwriteConfigured,

  // Fallback LocalStorage logic
  getLocalData: () => {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : defaultData;
  },

  saveLocalData: (data: any) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  },

  // Generic fetcher
  fetchCollection: async <T>(collectionKey: keyof typeof COLLECTIONS): Promise<T[]> => {
    if (isAppwriteConfigured && COLLECTIONS[collectionKey]) {
      try {
        const response = await databases.listDocuments(DB_ID!, COLLECTIONS[collectionKey]!, [
          Query.limit(100),
          Query.orderDesc('$createdAt')
        ]);
        return response.documents.map(doc => ({ ...doc, id: doc.$id } as unknown as T));
      } catch (error) {
        console.error(`Appwrite error fetching ${collectionKey}:`, error);
        return (sheetService.getLocalData() as any)[collectionKey];
      }
    }
    return (sheetService.getLocalData() as any)[collectionKey] || [];
  },

  // Generic adder
  addToCollection: async <T>(collectionKey: keyof typeof COLLECTIONS, item: any): Promise<void> => {
    if (isAppwriteConfigured && COLLECTIONS[collectionKey]) {
      try {
        const { id, ...data } = item;
        await databases.createDocument(DB_ID!, COLLECTIONS[collectionKey]!, ID.unique(), data);
        return;
      } catch (error) {
        console.error(`Appwrite error adding to ${collectionKey}:`, error);
      }
    }
    const data = sheetService.getLocalData();
    data[collectionKey].unshift(item);
    sheetService.saveLocalData(data);
  },

  // Generic updater
  updateInCollection: async <T>(collectionKey: keyof typeof COLLECTIONS, item: any): Promise<void> => {
    if (isAppwriteConfigured && COLLECTIONS[collectionKey]) {
      try {
        const { id, ...data } = item;
        await databases.updateDocument(DB_ID!, COLLECTIONS[collectionKey]!, id, data);
        return;
      } catch (error) {
        console.error(`Appwrite error updating ${collectionKey}:`, error);
      }
    }
    const data = sheetService.getLocalData();
    const index = data[collectionKey].findIndex((i: any) => i.id === item.id);
    if (index !== -1) {
      data[collectionKey][index] = item;
      sheetService.saveLocalData(data);
    }
  },

  // Generic deleter
  deleteFromCollection: async (collectionKey: keyof typeof COLLECTIONS, id: string): Promise<void> => {
    if (isAppwriteConfigured && COLLECTIONS[collectionKey]) {
      try {
        await databases.deleteDocument(DB_ID!, COLLECTIONS[collectionKey]!, id);
        return;
      } catch (error) {
        console.error(`Appwrite error deleting from ${collectionKey}:`, error);
      }
    }
    const data = sheetService.getLocalData();
    data[collectionKey] = data[collectionKey].filter((i: any) => i.id !== id);
    sheetService.saveLocalData(data);
  },

  // Specific methods (Async)
  getResidents: async (): Promise<Resident[]> => sheetService.fetchCollection<Resident>('residents'),
  addResident: async (resident: Resident) => sheetService.addToCollection('residents', resident),

  getDues: async (): Promise<DueRecord[]> => sheetService.fetchCollection<DueRecord>('dues'),
  addDue: async (due: DueRecord) => sheetService.addToCollection('dues', due),

  getAnnouncements: async (): Promise<Announcement[]> => sheetService.fetchCollection<Announcement>('announcements'),
  addAnnouncement: async (ann: Announcement) => sheetService.addToCollection('announcements', ann),
  updateAnnouncement: async (ann: Announcement) => sheetService.updateInCollection('announcements', ann),
  
  getActivities: async (): Promise<Activity[]> => sheetService.fetchCollection<Activity>('activities'),
  addActivity: async (activity: Activity) => sheetService.addToCollection('activities', activity),
  updateActivity: async (activity: Activity) => sheetService.updateInCollection('activities', activity),
  deleteActivity: async (id: string) => sheetService.deleteFromCollection('activities', id),
  
  getKasRT: async (): Promise<Transaction[]> => sheetService.fetchCollection<Transaction>('kasRT'),
  addKasRT: async (transaction: Transaction) => sheetService.addToCollection('kasRT', transaction),
  updateKasRT: async (transaction: Transaction) => sheetService.updateInCollection('kasRT', transaction),
  deleteKasRT: async (id: string) => sheetService.deleteFromCollection('kasRT', id),

  getKasGang: async (): Promise<KasGangRecord[]> => sheetService.fetchCollection<KasGangRecord>('kasGang'),

  getBankSampah: async (): Promise<WasteDeposit[]> => sheetService.fetchCollection<WasteDeposit>('bankSampah'),
  addBankSampah: async (deposit: WasteDeposit) => sheetService.addToCollection('bankSampah', deposit),
  updateBankSampah: async (deposit: WasteDeposit) => sheetService.updateInCollection('bankSampah', deposit),
  deleteBankSampah: async (id: string) => sheetService.deleteFromCollection('bankSampah', id),

  getGarbageSchedules: async (): Promise<GarbageSchedule[]> => sheetService.fetchCollection<GarbageSchedule>('garbageSchedules'),
  addGarbageSchedule: async (schedule: GarbageSchedule) => sheetService.addToCollection('garbageSchedules', schedule),
  updateGarbageSchedule: async (schedule: GarbageSchedule) => sheetService.updateInCollection('garbageSchedules', schedule),
  deleteGarbageSchedule: async (id: string) => sheetService.deleteFromCollection('garbageSchedules', id),

  getLetters: async (): Promise<Letter[]> => sheetService.fetchCollection<Letter>('letters'),
  addLetter: async (letter: Letter) => sheetService.addToCollection('letters', letter),

  // ... other methods can be implemented similarly
  getTrashSchedule: (): TrashSchedule[] => sheetService.getLocalData().trashSchedules,
};

