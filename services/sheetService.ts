
import { Client, Databases, ID, Query, Account, Permission, Role } from 'appwrite';
import { Resident, DueRecord, Announcement, Activity, TrashSchedule, Transaction, KasGangRecord, WasteDeposit, GarbageSchedule, Letter, Suggestion, OrganizationMember, AppUser, MudikRecord, SecurityGuard, GuestBookEntry, Package, SocialFundRecord, Asset, AssetLoan, ActivityLog, WAGatewayConfig, WAMessageTemplate, WAMessageLog } from '../types';

const client = new Client();
const endpoint = import.meta.env.VITE_APPWRITE_ENDPOINT;
const projectId = import.meta.env.VITE_APPWRITE_PROJECT_ID;

if (endpoint && projectId) {
  client.setEndpoint(endpoint).setProject(projectId);
}

const databases = new Databases(client);
const account = new Account(client);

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
  suggestions: import.meta.env.VITE_APPWRITE_SUGGESTIONS_COLLECTION_ID,
  organization: import.meta.env.VITE_APPWRITE_ORGANIZATION_COLLECTION_ID,
  users: import.meta.env.VITE_APPWRITE_USERS_COLLECTION_ID,
  mudik: import.meta.env.VITE_APPWRITE_MUDIK_COLLECTION_ID,
  security: import.meta.env.VITE_APPWRITE_SECURITY_COLLECTION_ID,
  guestbook: import.meta.env.VITE_APPWRITE_GUESTBOOK_COLLECTION_ID,
  packages: import.meta.env.VITE_APPWRITE_PACKAGES_COLLECTION_ID,
  socialFund: import.meta.env.VITE_APPWRITE_SOCIAL_FUND_COLLECTION_ID,
  assets: import.meta.env.VITE_APPWRITE_ASSETS_COLLECTION_ID,
  assetLoans: import.meta.env.VITE_APPWRITE_ASSET_LOANS_COLLECTION_ID,
  activityLogs: import.meta.env.VITE_APPWRITE_ACTIVITY_LOGS_COLLECTION_ID,
  waLogs: import.meta.env.VITE_APPWRITE_WA_LOGS_COLLECTION_ID,
  waConfig: import.meta.env.VITE_APPWRITE_WA_CONFIG_COLLECTION_ID,
  waTemplates: import.meta.env.VITE_APPWRITE_WA_TEMPLATES_COLLECTION_ID,
  socialFundSettings: import.meta.env.VITE_APPWRITE_SOCIAL_FUND_SETTINGS_COLLECTION_ID,
  systemFlags: import.meta.env.VITE_APPWRITE_SYSTEM_FLAGS_COLLECTION_ID,
};

const STORAGE_KEY = 'e_warga_db';

const defaultData = {
  residents: [
    {
      id: '1',
      noKK: '3201010101010001',
      statusKK: 'Sukaraya',
      statusRumah: 'Milik Sendiri',
      alamat: 'Jl. Melati No. 1',
      blok: 'B1',
      noRumah: '01',
      rt: '011',
      rw: '008',
      kelurahan: 'Sukaraya',
      kecamatan: 'Karang Bahagia',
      kota: 'Bekasi',
      provinsi: 'Jawa Barat',
      gang: 'Mawar',
      kepalaKeluarga: 'Abd Rohman',
      members: [
        { 
          nik: '3201010101010001', 
          nama: 'Abd Rohman', 
          peran: 'Kepala Keluarga',
          jenisKelamin: 'Laki-Laki',
          agama: 'Islam',
          tempatLahir: 'Bekasi',
          tanggalLahir: '1980-01-01',
          pendidikan: 'S1',
          pekerjaan: 'Wiraswasta',
          statusPerkawinan: 'Kawin',
          noWhatsapp: '081200000001'
        }
      ],
      noWhatsapp: '081200000001',
      status: 'Aktif'
    },
    {
      id: '2',
      noKK: '3201010101010002',
      statusKK: 'Sukaraya',
      statusRumah: 'Milik Sendiri',
      alamat: 'Jl. Melati No. 2',
      blok: 'B1',
      noRumah: '02',
      rt: '011',
      rw: '008',
      kelurahan: 'Sukaraya',
      kecamatan: 'Karang Bahagia',
      kota: 'Bekasi',
      provinsi: 'Jawa Barat',
      gang: 'Melati',
      kepalaKeluarga: 'Osa Darmawan',
      members: [
        { 
          nik: '3201010101010002', 
          nama: 'Osa Darmawan', 
          peran: 'Kepala Keluarga',
          jenisKelamin: 'Laki-Laki',
          agama: 'Islam',
          tempatLahir: 'Bekasi',
          tanggalLahir: '1985-02-02',
          pendidikan: 'S1',
          pekerjaan: 'Karyawan Swasta',
          statusPerkawinan: 'Kawin',
          noWhatsapp: '081200000002'
        }
      ],
      noWhatsapp: '081200000002',
      status: 'Aktif'
    },
    {
      id: '3',
      noKK: '3201010101010003',
      statusKK: 'Sukaraya',
      statusRumah: 'Milik Sendiri',
      alamat: 'Jl. Melati No. 3',
      blok: 'B1',
      noRumah: '03',
      rt: '011',
      rw: '008',
      kelurahan: 'Sukaraya',
      kecamatan: 'Karang Bahagia',
      kota: 'Bekasi',
      provinsi: 'Jawa Barat',
      gang: 'Anggrek',
      kepalaKeluarga: 'Subandriyo',
      members: [
        { 
          nik: '3201010101010003', 
          nama: 'Subandriyo', 
          peran: 'Kepala Keluarga',
          jenisKelamin: 'Laki-Laki',
          agama: 'Islam',
          tempatLahir: 'Bekasi',
          tanggalLahir: '1975-03-03',
          pendidikan: 'SMA',
          pekerjaan: 'Wiraswasta',
          statusPerkawinan: 'Kawin',
          noWhatsapp: '081200000003'
        }
      ],
      noWhatsapp: '081200000003',
      status: 'Aktif'
    },
    {
      id: '4',
      noKK: '3201010101010004',
      statusKK: 'Sukaraya',
      statusRumah: 'Milik Sendiri',
      alamat: 'Jl. Melati No. 4',
      blok: 'B1',
      noRumah: '04',
      rt: '011',
      rw: '008',
      kelurahan: 'Sukaraya',
      kecamatan: 'Karang Bahagia',
      kota: 'Bekasi',
      provinsi: 'Jawa Barat',
      gang: 'Kenanga',
      kepalaKeluarga: 'Lisna',
      members: [
        { 
          nik: '3201010101010004', 
          nama: 'Lisna', 
          peran: 'Kepala Keluarga',
          jenisKelamin: 'Perempuan',
          agama: 'Islam',
          tempatLahir: 'Bekasi',
          tanggalLahir: '1990-04-04',
          pendidikan: 'SMA',
          pekerjaan: 'Ibu Rumah Tangga',
          statusPerkawinan: 'Kawin',
          noWhatsapp: '081200000004'
        }
      ],
      noWhatsapp: '081200000004',
      status: 'Aktif'
    },
    {
      id: '5',
      noKK: '3201010101010005',
      statusKK: 'Sukaraya',
      statusRumah: 'Milik Sendiri',
      alamat: 'Jl. Melati No. 5',
      blok: 'B1',
      noRumah: '05',
      rt: '011',
      rw: '008',
      kelurahan: 'Sukaraya',
      kecamatan: 'Karang Bahagia',
      kota: 'Bekasi',
      provinsi: 'Jawa Barat',
      gang: 'Mawar',
      kepalaKeluarga: 'Wachid Ansori',
      members: [
        { 
          nik: '3201010101010005', 
          nama: 'Wachid Ansori', 
          peran: 'Kepala Keluarga',
          jenisKelamin: 'Laki-Laki',
          agama: 'Islam',
          tempatLahir: 'Bekasi',
          tanggalLahir: '1982-05-05',
          pendidikan: 'S1',
          pekerjaan: 'Karyawan Swasta',
          statusPerkawinan: 'Kawin',
          noWhatsapp: '081200000005'
        }
      ],
      noWhatsapp: '081200000005',
      status: 'Aktif'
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
  letters: [],
  suggestions: [],
  organization: [
    { id: '1', position: 'Ketua RT', name: 'Abd Rohman', period: '2023-2026', order: 1 },
    { id: '2', position: 'Sekretaris', name: 'Osa Darmawan', period: '2023-2026', order: 2 },
    { id: '3', position: 'Bendahara', name: 'Subandriyo', period: '2023-2026', order: 3 },
    { id: '4', position: 'Linmas', name: 'Lisna', period: '2023-2026', order: 4 },
    { id: '5', position: 'Humas', name: 'Wachid Ansori', period: '2023-2026', order: 5 }
  ],
  users: [
    { 
      id: 'admin', 
      username: 'osadarmawan', 
      email: 'osadarmawan@gmail.com',
      password: 'logik@123', 
      role: 'admin', 
      allowedMenus: [], // Empty means all for admin
      name: 'Osa Darmawan' 
    },
    {
      id: 'warga',
      username: 'warga',
      password: 'warga123',
      role: 'warga',
      allowedMenus: [],
      name: 'Warga Default'
    }
  ],
  mudik: [
    {
      id: '1',
      residentId: '1',
      departureDate: '2024-04-05',
      returnDate: '2024-04-15',
      destination: 'Yogyakarta',
      transportation: 'Kereta Api',
      status: 'Dalam Perjalanan',
      notes: 'Tolong periksa rumah setiap malam.',
      reportedAt: '2024-04-01T10:00:00Z',
      reportedBy: 'Abd Rohman'
    },
    {
      id: '2',
      residentId: '2',
      departureDate: '2024-04-06',
      returnDate: '2024-04-14',
      destination: 'Solo',
      transportation: 'Mobil Pribadi',
      status: 'Selesai',
      notes: 'Titip kunci di pos satpam.',
      reportedAt: '2024-04-02T14:30:00Z',
      reportedBy: 'Osa Darmawan'
    }
  ],
  security: [],
  guestbook: [],
  packages: [],
  socialFund: [],
  assets: [],
  activityLogs: [],
  waLogs: []
};

const isAppwriteConfigured = !!(endpoint && projectId && DB_ID);

let currentUserRole: string = 'warga';

export const sheetService = {
  // Helper to check if we should use Appwrite
  useAppwrite: () => isAppwriteConfigured,

  // Set current user role for permission checks
  setRole: (role: string) => {
    currentUserRole = role;
  },

  // Appwrite Auth integration
  loginAppwrite: async () => {
    if (!isAppwriteConfigured) return;
    try {
      // Check if already logged in
      try {
        const session = await account.get();
        if (session) return;
      } catch (e) {
        // Not logged in, create anonymous session
        await account.createAnonymousSession();
      }
    } catch (error) {
      console.error('Appwrite Anonymous Auth Error:', error);
    }
  },

  loginAppwriteWithEmail: async (email: string, password?: string) => {
    if (!isAppwriteConfigured) return;
    try {
      // Check if already logged in as this user
      try {
        const currentAccount = await account.get();
        if (currentAccount.email === email) return;
        // If logged in as someone else, logout first
        await account.deleteSession('current');
      } catch (e) {
        // Not logged in, proceed
      }

      if (password) {
        try {
          await account.createEmailPasswordSession(email, password);
        } catch (loginErr: any) {
          // If user not found (code 401/404 depending on Appwrite version/config)
          // or if it's the first time the admin logs in, try to create the account
          if (loginErr.code === 401 || loginErr.code === 404 || loginErr.message?.toLowerCase().includes('not found')) {
            try {
              // Try to create the account in Appwrite Auth
              // We use a simple name from the email prefix
              const name = email.split('@')[0];
              await account.create(ID.unique(), email, password, name);
              // Try login again after creation
              await account.createEmailPasswordSession(email, password);
            } catch (createErr) {
              console.error('Failed to auto-create Appwrite Auth account:', createErr);
              throw loginErr; // Throw original login error if creation fails
            }
          } else {
            throw loginErr;
          }
        }
      } else {
        await account.createAnonymousSession();
      }
    } catch (error) {
      console.error('Appwrite Email Auth Error:', error);
      await sheetService.loginAppwrite();
    }
  },

  logoutAppwrite: async () => {
    if (!isAppwriteConfigured) return;
    try {
      await account.deleteSession('current');
    } catch (error) {
      console.error('Appwrite Logout Error:', error);
    }
  },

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
          Query.limit(5000),
          Query.orderDesc('$createdAt')
        ]);
        return response.documents.map(doc => {
          const item = { ...doc, id: doc.$id } as any;
          // Parse complex fields back from JSON string
          if (item.members && typeof item.members === 'string') {
            try { item.members = JSON.parse(item.members); } catch (e) { item.members = []; }
          }
          if (item.gang && collectionKey === 'garbageSchedules' && typeof item.gang === 'string') {
            try { item.gang = JSON.parse(item.gang); } catch (e) { item.gang = []; }
          }
          if (item.allowedMenus && collectionKey === 'users' && typeof item.allowedMenus === 'string') {
            try { item.allowedMenus = JSON.parse(item.allowedMenus); } catch (e) { item.allowedMenus = []; }
          }
          // Convert numeric fields back from strings if they were stored as strings
          if (collectionKey === 'kasRT' || collectionKey === 'kasGang' || collectionKey === 'socialFund' || collectionKey === 'assets' || collectionKey === 'assetLoans') {
            if (typeof item.quantity === 'string') item.quantity = Number(item.quantity);
            if (typeof item.unitPrice === 'string') item.unitPrice = Number(item.unitPrice);
            if (typeof item.amount === 'string') item.amount = Number(item.amount);
            if (typeof item.purchasePrice === 'string') item.purchasePrice = Number(item.purchasePrice);
          }
          if (collectionKey === 'mudik') {
            item.startDate = item.startDate || item.departureDate || '';
            item.endDate = item.endDate || item.returnDate || '';
            item.residentId = item.residentId || item.resident_id || '';
          }
          return item as unknown as T;
        });
      } catch (error: any) {
        // Suppress logging for permission errors for warga users to avoid console clutter
        const isPermissionError = error?.code === 401 || error?.code === 403;
        
        if (!isPermissionError) {
          console.error(`Appwrite error fetching ${collectionKey}:`, error);
        } else {
          console.warn(`Permission denied for ${collectionKey}. Falling back to local data.`);
        }
        const localData = sheetService.getLocalData() as any;
        return localData[collectionKey] || (defaultData as any)[collectionKey] || [];
      }
    }
    const localData = sheetService.getLocalData() as any;
    const items = (localData[collectionKey] || (defaultData as any)[collectionKey] || []) as any[];
    return items.map(item => {
      if (collectionKey === 'mudik') {
        item.startDate = item.startDate || item.departureDate || '';
        item.endDate = item.endDate || item.returnDate || '';
        item.residentId = item.residentId || item.resident_id || '';
      }
      return item;
    }) as unknown as T[];
  },

  // Generic adder
  addToCollection: async <T>(collectionKey: keyof typeof COLLECTIONS, item: any, customPermissions?: string[]): Promise<void> => {
    if (isAppwriteConfigured && COLLECTIONS[collectionKey]) {
      try {
        const { id, ...data } = item;
        
        // Stringify complex fields for Appwrite Text columns
        if (collectionKey === 'residents') {
          // Ensure required fields are present
          data.nik = data.nik || '';
          data.nama = data.nama || data.kepalaKeluarga || '';
          data.alamat = data.alamat || '';
          data.noKK = data.noKK || '';

          if (data.members && typeof data.members !== 'string') {
            // Extract head of family data for top-level attributes in Appwrite
            const membersArray = Array.isArray(data.members) ? data.members : [];
            const head = membersArray.find((m: any) => m.peran === 'Kepala Keluarga') || membersArray[0];
            
            if (head) {
              data.nik = head.nik || data.nik;
              data.nama = head.nama || data.nama;
              data.tempatLahir = head.tempatLahir || '';
              data.tanggalLahir = head.tanggalLahir || '';
              data.pekerjaan = head.pekerjaan || '';
              
              // Normalize jenisKelamin to match Appwrite Enum (Laki-Laki / Perempuan)
              let jk = String(head.jenisKelamin || '').trim();
              if (jk.toLowerCase().startsWith('l')) jk = 'Laki-Laki';
              else if (jk.toLowerCase().startsWith('p')) jk = 'Perempuan';
              else jk = 'Laki-Laki'; // Default fallback
              data.jenisKelamin = jk;
            }
            
            data.members = JSON.stringify(data.members);
          }
        }
        if (data.gang && collectionKey === 'garbageSchedules' && Array.isArray(data.gang)) {
          data.gang = JSON.stringify(data.gang);
        }
        if (data.allowedMenus && collectionKey === 'users' && Array.isArray(data.allowedMenus)) {
          data.allowedMenus = JSON.stringify(data.allowedMenus);
        }

        // Convert numeric fields for Appwrite
        if (collectionKey === 'kasRT' || collectionKey === 'kasGang' || collectionKey === 'socialFund' || collectionKey === 'assets' || collectionKey === 'assetLoans') {
          if (data.quantity !== undefined) data.quantity = Math.round(Number(data.quantity));
          if (data.unitPrice !== undefined) data.unitPrice = Math.round(Number(data.unitPrice));
          if (data.amount !== undefined) data.amount = Math.round(Number(data.amount));
          if (data.purchasePrice !== undefined) data.purchasePrice = Math.round(Number(data.purchasePrice));
        }
        if (collectionKey === 'dues') {
          if (data.month !== undefined) data.month = Math.round(Number(data.month));
          if (data.year !== undefined) data.year = Math.round(Number(data.year));
          if (data.amount !== undefined) data.amount = Math.round(Number(data.amount));
        }
        if (collectionKey === 'bankSampah') {
          if (data.weight !== undefined) data.weight = Number(data.weight);
          if (data.pricePerKg !== undefined) data.pricePerKg = Math.round(Number(data.pricePerKg));
          if (data.totalValue !== undefined) data.totalValue = Math.round(Number(data.totalValue));
        }
        if (collectionKey === 'organization') {
          if (data.order !== undefined) data.order = Math.round(Number(data.order));
        }
        if (collectionKey === 'mudik') {
          delete data.residentName;
          delete data.alamat;
          delete data.blok;
          delete data.noRumah;
          delete data.gang;
          delete data.transportation;
          delete data.reportedAt;
          delete data.reportedBy;
        }

        let retries = 3;
        while (retries > 0) {
          try {
            await databases.createDocument(
              DB_ID!, 
              COLLECTIONS[collectionKey]!, 
              ID.unique(), 
              data,
              customPermissions
            );
            return;
          } catch (error: any) {
            if (error?.code === 429 && retries > 1) {
              retries--;
              await new Promise(resolve => setTimeout(resolve, 2000)); // wait 2 seconds
              continue;
            }
            throw error;
          }
        }
      } catch (error) {
        console.error(`Appwrite error adding to ${collectionKey}:`, error);
      }
    }
    const data = sheetService.getLocalData();
    if (!data[collectionKey]) {
      data[collectionKey] = (defaultData as any)[collectionKey] || [];
    }
    data[collectionKey].unshift(item);
    sheetService.saveLocalData(data);
  },

  // Bulk adder with rate limiting for Appwrite
  bulkAddToCollection: async <T>(collectionKey: keyof typeof COLLECTIONS, items: any[]): Promise<void> => {
    if (isAppwriteConfigured && COLLECTIONS[collectionKey]) {
      // Process in small batches or with delay to avoid 429
      for (let i = 0; i < items.length; i++) {
        await sheetService.addToCollection(collectionKey, items[i]);
        // Delay to avoid rate limit
        await new Promise(resolve => setTimeout(resolve, 300));
      }
      return;
    }
    
    // Local storage bulk add
    const data = sheetService.getLocalData();
    if (!data[collectionKey]) {
      data[collectionKey] = (defaultData as any)[collectionKey] || [];
    }
    data[collectionKey] = [...items, ...data[collectionKey]];
    sheetService.saveLocalData(data);
  },

  // Generic updater
  updateInCollection: async <T>(collectionKey: keyof typeof COLLECTIONS, item: any): Promise<void> => {
    if (isAppwriteConfigured && COLLECTIONS[collectionKey]) {
      try {
        // Strip Appwrite system attributes and the 'id' field
        const { id, $id, $createdAt, $updatedAt, $permissions, $databaseId, $collectionId, ...data } = item;

        // Stringify complex fields for Appwrite Text columns
        if (collectionKey === 'residents') {
          // Ensure required fields are present
          data.nik = data.nik || '';
          data.nama = data.nama || data.kepalaKeluarga || '';
          data.alamat = data.alamat || '';
          data.noKK = data.noKK || '';

          if (data.members && typeof data.members !== 'string') {
            // Extract head of family data for top-level attributes in Appwrite
            const membersArray = Array.isArray(data.members) ? data.members : [];
            const head = membersArray.find((m: any) => m.peran === 'Kepala Keluarga') || membersArray[0];
            
            if (head) {
              data.nik = head.nik || data.nik;
              data.nama = head.nama || data.nama;
              data.tempatLahir = head.tempatLahir || '';
              data.tanggalLahir = head.tanggalLahir || '';
              data.pekerjaan = head.pekerjaan || '';
              
              // Normalize jenisKelamin to match Appwrite Enum (Laki-Laki / Perempuan)
              let jk = String(head.jenisKelamin || '').trim();
              if (jk.toLowerCase().startsWith('l')) jk = 'Laki-Laki';
              else if (jk.toLowerCase().startsWith('p')) jk = 'Perempuan';
              else jk = 'Laki-Laki'; // Default fallback
              data.jenisKelamin = jk;
            }
            
            data.members = JSON.stringify(data.members);
          }
        }
        if (data.gang && collectionKey === 'garbageSchedules' && Array.isArray(data.gang)) {
          data.gang = JSON.stringify(data.gang);
        }
        if (data.allowedMenus && collectionKey === 'users' && Array.isArray(data.allowedMenus)) {
          data.allowedMenus = JSON.stringify(data.allowedMenus);
        }

        // Convert numeric fields for Appwrite
        if (collectionKey === 'kasRT' || collectionKey === 'kasGang' || collectionKey === 'socialFund' || collectionKey === 'assets' || collectionKey === 'assetLoans') {
          if (data.quantity !== undefined) data.quantity = Math.round(Number(data.quantity));
          if (data.unitPrice !== undefined) data.unitPrice = Math.round(Number(data.unitPrice));
          if (data.amount !== undefined) data.amount = Math.round(Number(data.amount));
          if (data.purchasePrice !== undefined) data.purchasePrice = Math.round(Number(data.purchasePrice));
        }
        if (collectionKey === 'dues') {
          if (data.month !== undefined) data.month = Math.round(Number(data.month));
          if (data.year !== undefined) data.year = Math.round(Number(data.year));
          if (data.amount !== undefined) data.amount = Math.round(Number(data.amount));
        }
        if (collectionKey === 'bankSampah') {
          if (data.weight !== undefined) data.weight = Number(data.weight);
          if (data.pricePerKg !== undefined) data.pricePerKg = Math.round(Number(data.pricePerKg));
          if (data.totalValue !== undefined) data.totalValue = Math.round(Number(data.totalValue));
        }
        if (collectionKey === 'organization') {
          if (data.order !== undefined) data.order = Math.round(Number(data.order));
        }
        if (collectionKey === 'mudik') {
          delete data.residentName;
          delete data.alamat;
          delete data.blok;
          delete data.noRumah;
          delete data.gang;
          delete data.transportation;
          delete data.reportedAt;
          delete data.reportedBy;
        }

        let retries = 3;
        while (retries > 0) {
          try {
            await databases.updateDocument(DB_ID!, COLLECTIONS[collectionKey]!, id, data);
            return;
          } catch (error: any) {
            if (error?.code === 429 && retries > 1) {
              retries--;
              await new Promise(resolve => setTimeout(resolve, 2000));
              continue;
            }
            // If it's a permission error, we should probably throw it so the UI can inform the user
            if (error?.code === 401 || error?.code === 403) {
              console.error(`Appwrite permission error updating ${collectionKey}:`, error);
              throw error;
            }
            throw error;
          }
        }
      } catch (error) {
        console.error(`Appwrite error updating ${collectionKey}:`, error);
        // Re-throw to let the UI handle it
        throw error;
      }
    }
    
    // Fallback to local storage only if Appwrite is not configured or explicitly failed
    const data = sheetService.getLocalData();
    if (!data[collectionKey]) {
      data[collectionKey] = (defaultData as any)[collectionKey] || [];
    }
    const index = data[collectionKey].findIndex((i: any) => i.id === item.id);
    if (index !== -1) {
      data[collectionKey][index] = item;
      sheetService.saveLocalData(data);
    }
  },

  // Generic deleter
  deleteFromCollection: async (collectionKey: keyof typeof COLLECTIONS, id: string): Promise<void> => {
    if (currentUserRole !== 'admin') {
      alert('Akses Ditolak: Hanya Admin yang dapat menghapus data.');
      throw new Error('Hanya Admin yang dapat menghapus data.');
    }
    if (isAppwriteConfigured && COLLECTIONS[collectionKey]) {
      try {
        let retries = 3;
        while (retries > 0) {
          try {
            await databases.deleteDocument(DB_ID!, COLLECTIONS[collectionKey]!, id);
            return;
          } catch (error: any) {
            if (error?.code === 429 && retries > 1) {
              retries--;
              await new Promise(resolve => setTimeout(resolve, 2000));
              continue;
            }
            throw error;
          }
        }
      } catch (error) {
        console.error(`Appwrite error deleting from ${collectionKey}:`, error);
      }
    }
    const data = sheetService.getLocalData();
    if (!data[collectionKey]) {
      data[collectionKey] = (defaultData as any)[collectionKey] || [];
    }
    data[collectionKey] = data[collectionKey].filter((i: any) => i.id !== id);
    sheetService.saveLocalData(data);
  },

  // Specific methods (Async)
  getResidents: async (): Promise<Resident[]> => sheetService.fetchCollection<Resident>('residents'),
  addResident: async (resident: Resident) => sheetService.addToCollection('residents', resident),
  updateResident: async (resident: Resident) => sheetService.updateInCollection('residents', resident),
  deleteResident: async (id: string) => sheetService.deleteFromCollection('residents', id),

  getDues: async (): Promise<DueRecord[]> => sheetService.fetchCollection<DueRecord>('dues'),
  addDue: async (due: DueRecord) => sheetService.addToCollection('dues', due),
  updateDue: async (due: DueRecord) => sheetService.updateInCollection('dues', due),
  deleteDue: async (id: string) => sheetService.deleteFromCollection('dues', id),

  getAnnouncements: async (): Promise<Announcement[]> => sheetService.fetchCollection<Announcement>('announcements'),
  addAnnouncement: async (ann: Announcement) => sheetService.addToCollection('announcements', ann),
  updateAnnouncement: async (ann: Announcement) => sheetService.updateInCollection('announcements', ann),
  deleteAnnouncement: async (id: string) => sheetService.deleteFromCollection('announcements', id),
  
  getActivities: async (): Promise<Activity[]> => sheetService.fetchCollection<Activity>('activities'),
  addActivity: async (activity: Activity) => sheetService.addToCollection('activities', activity),
  updateActivity: async (activity: Activity) => sheetService.updateInCollection('activities', activity),
  deleteActivity: async (id: string) => sheetService.deleteFromCollection('activities', id),
  
  getKasRT: async (): Promise<Transaction[]> => sheetService.fetchCollection<Transaction>('kasRT'),
  addKasRT: async (transaction: Transaction) => sheetService.addToCollection('kasRT', transaction),
  updateKasRT: async (transaction: Transaction) => sheetService.updateInCollection('kasRT', transaction),
  deleteKasRT: async (id: string) => sheetService.deleteFromCollection('kasRT', id),

  getKasGang: async (): Promise<KasGangRecord[]> => sheetService.fetchCollection<KasGangRecord>('kasGang'),
  addKasGang: async (record: KasGangRecord) => sheetService.addToCollection('kasGang', record),
  updateKasGang: async (record: KasGangRecord) => sheetService.updateInCollection('kasGang', record),
  deleteKasGang: async (id: string) => sheetService.deleteFromCollection('kasGang', id),

  getBankSampah: async (): Promise<WasteDeposit[]> => sheetService.fetchCollection<WasteDeposit>('bankSampah'),
  addBankSampah: async (deposit: WasteDeposit) => sheetService.addToCollection('bankSampah', deposit),
  updateBankSampah: async (deposit: WasteDeposit) => sheetService.updateInCollection('bankSampah', deposit),
  deleteBankSampah: async (id: string) => sheetService.deleteFromCollection('bankSampah', id),

  getGarbageSchedules: async (): Promise<GarbageSchedule[]> => sheetService.fetchCollection<GarbageSchedule>('garbageSchedules'),
  addGarbageSchedule: async (schedule: GarbageSchedule) => sheetService.addToCollection('garbageSchedules', schedule),
  updateGarbageSchedule: async (schedule: GarbageSchedule) => sheetService.updateInCollection('garbageSchedules', schedule),
  deleteGarbageSchedule: async (id: string) => sheetService.deleteFromCollection('garbageSchedules', id),

  getLetters: async (): Promise<Letter[]> => sheetService.fetchCollection<Letter>('letters'),
  addLetter: async (letter: Letter): Promise<void> => {
    await sheetService.addToCollection('letters', letter);
  },
  updateLetter: async (letter: Letter) => sheetService.updateInCollection('letters', letter),
  deleteLetter: async (id: string) => sheetService.deleteFromCollection('letters', id),
  
  getSuggestions: async (): Promise<Suggestion[]> => sheetService.fetchCollection<Suggestion>('suggestions'),
  addSuggestion: async (suggestion: Suggestion): Promise<void> => {
    await sheetService.addToCollection('suggestions', suggestion);
  },
  updateSuggestion: async (suggestion: Suggestion) => sheetService.updateInCollection('suggestions', suggestion),
  deleteSuggestion: async (id: string) => sheetService.deleteFromCollection('suggestions', id),

  getOrganization: async (): Promise<OrganizationMember[]> => sheetService.fetchCollection<OrganizationMember>('organization'),
  addOrganizationMember: async (member: OrganizationMember) => sheetService.addToCollection('organization', member),
  updateOrganizationMember: async (member: OrganizationMember) => sheetService.updateInCollection('organization', member),
  deleteOrganizationMember: async (id: string) => sheetService.deleteFromCollection('organization', id),

  getUsers: async (): Promise<AppUser[]> => sheetService.fetchCollection<AppUser>('users'),
  addUser: async (user: AppUser) => sheetService.addToCollection('users', user),
  updateUser: async (user: AppUser) => sheetService.updateInCollection('users', user),
  deleteUser: async (id: string) => sheetService.deleteFromCollection('users', id),

  getMudikRecords: async (): Promise<MudikRecord[]> => sheetService.fetchCollection<MudikRecord>('mudik'),
  addMudikRecord: async (record: MudikRecord): Promise<void> => {
    await sheetService.addToCollection('mudik', record);
  },
  updateMudikRecord: async (record: MudikRecord) => sheetService.updateInCollection('mudik', record),
  deleteMudikRecord: async (id: string) => sheetService.deleteFromCollection('mudik', id),

  getSecurityGuards: async (): Promise<SecurityGuard[]> => sheetService.fetchCollection<SecurityGuard>('security'),
  addSecurityGuard: async (guard: SecurityGuard) => sheetService.addToCollection('security', guard),
  updateSecurityGuard: async (guard: SecurityGuard) => sheetService.updateInCollection('security', guard),
  deleteSecurityGuard: async (id: string) => sheetService.deleteFromCollection('security', id),

  getGuestBookEntries: async (): Promise<GuestBookEntry[]> => sheetService.fetchCollection<GuestBookEntry>('guestbook'),
  addGuestBookEntry: async (entry: GuestBookEntry) => sheetService.addToCollection('guestbook', entry),
  updateGuestBookEntry: async (entry: GuestBookEntry) => sheetService.updateInCollection('guestbook', entry),
  deleteGuestBookEntry: async (id: string) => sheetService.deleteFromCollection('guestbook', id),

  getPackages: async (): Promise<Package[]> => sheetService.fetchCollection<Package>('packages'),
  addPackage: async (pkg: Package) => sheetService.addToCollection('packages', pkg),
  updatePackage: async (pkg: Package) => sheetService.updateInCollection('packages', pkg),
  deletePackage: async (id: string) => sheetService.deleteFromCollection('packages', id),

  getWALogs: async (): Promise<WAMessageLog[]> => sheetService.fetchCollection<WAMessageLog>('waLogs'),
  addWALog: async (log: WAMessageLog) => sheetService.addToCollection('waLogs', log),
  updateWALog: async (log: WAMessageLog) => sheetService.updateInCollection('waLogs', log),
  deleteWALog: async (id: string) => sheetService.deleteFromCollection('waLogs', id),

  getSocialFunds: async (): Promise<SocialFundRecord[]> => sheetService.fetchCollection<SocialFundRecord>('socialFund'),
  addSocialFund: async (record: SocialFundRecord) => sheetService.addToCollection('socialFund', record),
  updateSocialFund: async (record: SocialFundRecord) => sheetService.updateInCollection('socialFund', record),
  deleteSocialFund: async (id: string) => sheetService.deleteFromCollection('socialFund', id),

  getAssets: async (): Promise<Asset[]> => sheetService.fetchCollection<Asset>('assets'),
  addAsset: async (asset: Asset) => sheetService.addToCollection('assets', asset),
  updateAsset: async (asset: Asset) => sheetService.updateInCollection('assets', asset),
  deleteAsset: async (id: string) => sheetService.deleteFromCollection('assets', id),
  
  // Asset Loans
  getAssetLoans: async (): Promise<AssetLoan[]> => sheetService.fetchCollection<AssetLoan>('assetLoans'),
  addAssetLoan: async (loan: Omit<AssetLoan, 'id'>) => sheetService.addToCollection('assetLoans', loan),
  updateAssetLoan: async (loan: AssetLoan) => sheetService.updateInCollection('assetLoans', loan),
  deleteAssetLoan: async (id: string) => sheetService.deleteFromCollection('assetLoans', id),

  // Activity Logs
  getActivityLogs: async (): Promise<ActivityLog[]> => {
    const logs = await sheetService.fetchCollection<ActivityLog>('activityLogs');
    return logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  },
  addActivityLog: async (action: string, module: string, description: string, user: string) => {
    const log: ActivityLog = {
      id: Date.now().toString(),
      action,
      module,
      description,
      user,
      timestamp: new Date().toISOString()
    };
    try {
      return await sheetService.addToCollection('activityLogs', log);
    } catch (error: any) {
      if (error?.code === 401 || error?.code === 403) {
        console.warn('Permission denied to add activity log. Please check Appwrite permissions for activityLogs collection.');
        return;
      }
      console.error('Error adding to activityLogs:', error);
    }
  },

  // Seed default admin and warga if they don't exist
  checkAndSeedUsers: async (): Promise<void> => {
    if (!isAppwriteConfigured) {
      return;
    }
    try {
      const users = await sheetService.getUsers();
      
      // Check if osadarmawan exists specifically
      const osadarmawan = users.find(u => {
        const uName = (u.username || (u as any).userName || (u as any).Username || (u as any).name || '').toString().trim().toLowerCase();
        return uName === 'osadarmawan';
      });

      if (!osadarmawan) {
        const defaultAdmin: AppUser = {
          id: 'admin_osa',
          username: 'osadarmawan',
          email: 'osadarmawan@gmail.com',
          password: 'logik@123',
          role: 'admin',
          name: 'Osa Darmawan',
          allowedMenus: []
        };
        await sheetService.addUser(defaultAdmin);
      } else {
        // Ensure password matches default if it's the admin account and they are having trouble
        const uPass = (osadarmawan.password || (osadarmawan as any).Password || (osadarmawan as any).pass || '').toString();
        if (uPass !== 'logik@123') {
          try {
            await sheetService.updateUser({ ...osadarmawan, password: 'logik@123' });
          } catch (e) {
            // Ignore
          }
        }
      }

      // Check if warga exists specifically
      const warga = users.find(u => u.username && u.username.toLowerCase() === 'warga');
      if (!warga) {
        const defaultWarga: AppUser = {
          id: 'warga_default',
          username: 'warga',
          password: 'warga123',
          role: 'warga',
          name: 'Warga Default',
          allowedMenus: []
        };
        await sheetService.addUser(defaultWarga);
        console.log('Default warga seeded successfully');
      }
    } catch (error) {
      console.error('Error seeding default users:', error);
    }
  },

  // New registration logic
  registerUser: async (userData: any, residentData: any): Promise<void> => {
    // 1. Check if resident exists by NIK
    const residents = await sheetService.getResidents();
    const existingResident = residents.find(r => r.nik === residentData.nik);

    let residentId = '';
    let noKK = residentData.noKK;
    const newUserId = ID.unique();

    if (existingResident) {
      residentId = existingResident.id;
      noKK = existingResident.noKK;
    } else {
      // Create new resident with status 'Menunggu Verifikasi'
      const resId = ID.unique();
      const newResident: Resident = {
        ...residentData,
        id: resId,
        status: 'Menunggu Verifikasi',
        members: [
          {
            nik: residentData.nik,
            nama: residentData.name,
            peran: 'Kepala Keluarga',
            jenisKelamin: residentData.jenisKelamin || 'Laki-Laki',
            agama: '',
            tempatLahir: '',
            tanggalLahir: '',
            pendidikan: '',
            pekerjaan: '',
            statusPerkawinan: '',
            noWhatsapp: residentData.noWhatsapp,
            status: 'Aktif'
          }
        ]
      };
      
      // Set permissions: Admins/Secretaries can do everything, this specific user can read/update
      const permissions = [
        Permission.read(Role.team('admins')),
        Permission.update(Role.team('admins')),
        Permission.delete(Role.team('admins')),
        Permission.read(Role.team('secretaries')),
        Permission.update(Role.team('secretaries')),
        Permission.read(Role.user(newUserId)),
        Permission.update(Role.user(newUserId)),
      ];

      await sheetService.addToCollection('residents', newResident, permissions);
      residentId = resId;
    }

    // 2. Create user account
    const newUser: AppUser = {
      id: newUserId,
      username: userData.username,
      password: userData.password,
      role: 'warga',
      name: residentData.name,
      residentId: residentId,
      noKK: noKK,
      allowedMenus: []
    };
    await sheetService.addToCollection('users', newUser, [
      Permission.read(Role.team('admins')),
      Permission.update(Role.team('admins')),
      Permission.read(Role.user(newUserId)),
      Permission.update(Role.user(newUserId)),
    ]);
  },

  // ... other methods can be implemented similarly
  getTrashSchedule: async (): Promise<TrashSchedule[]> => {
    if (isAppwriteConfigured) {
      // If we had a collection for this, we'd use it. 
      // For now, let's keep it local but async for consistency.
      return (sheetService.getLocalData() as any).trashSchedules || [];
    }
    return (sheetService.getLocalData() as any).trashSchedules || [];
  },

  // WA Gateway Config
  getWAConfig: async (): Promise<WAGatewayConfig> => {
    if (isAppwriteConfigured && COLLECTIONS.waConfig) {
      try {
        const response = await databases.listDocuments(DB_ID, COLLECTIONS.waConfig, [
          Query.limit(1)
        ]);
        if (response.documents.length > 0) {
          return response.documents[0] as unknown as WAGatewayConfig;
        }
      } catch (error) {
        console.error('Error fetching WA config from Appwrite:', error);
      }
    }

    const stored = localStorage.getItem('wa_config');
    if (stored) return JSON.parse(stored);
    return {
      id: '1',
      provider: 'Fonnte',
      apiKey: '',
      senderNumber: '',
      status: 'Disconnected',
      updatedAt: new Date().toISOString(),
      dueDate: '10'
    };
  },

  saveWAConfig: async (config: WAGatewayConfig): Promise<void> => {
    if (isAppwriteConfigured && COLLECTIONS.waConfig) {
      try {
        const response = await databases.listDocuments(DB_ID, COLLECTIONS.waConfig, [
          Query.limit(1)
        ]);
        
        const { $id, $databaseId, $collectionId, $createdAt, $updatedAt, $permissions, ...data } = config as any;
        
        if (response.documents.length > 0) {
          await databases.updateDocument(DB_ID, COLLECTIONS.waConfig, response.documents[0].$id, data);
        } else {
          await databases.createDocument(DB_ID, COLLECTIONS.waConfig, ID.unique(), data);
        }
      } catch (error) {
        console.error('Error saving WA config to Appwrite:', error);
      }
    }
    localStorage.setItem('wa_config', JSON.stringify(config));
  },

  // WA Templates
  getWATemplates: async (): Promise<WAMessageTemplate[]> => {
    if (isAppwriteConfigured && COLLECTIONS.waTemplates) {
      try {
        const response = await databases.listDocuments(DB_ID, COLLECTIONS.waTemplates);
        if (response.documents.length > 0) {
          return response.documents as unknown as WAMessageTemplate[];
        }
      } catch (error) {
        console.error('Error fetching WA templates from Appwrite:', error);
      }
    }

    const stored = localStorage.getItem('wa_templates');
    if (stored) return JSON.parse(stored);
    return [
      {
        id: '1',
        name: 'Tagihan Iuran Bulanan',
        category: 'Tagihan',
        content: 'Halo [NAMA], ini adalah pengingat untuk iuran bulanan Anda di Blok [BLOK] No [NOMOR]. Jatuh tempo tanggal [TGL_JATUH_TEMPO]. Mohon segera melakukan pembayaran. Terima kasih.',
        variables: ['NAMA', 'BLOK', 'NOMOR', 'TGL_JATUH_TEMPO']
      },
      {
        id: '2',
        name: 'Ajakan Kerja Bakti',
        category: 'Informasi',
        content: 'Halo [NAMA], mari bergabung dalam kegiatan kerja bakti hari Minggu ini pukul 07.00 di lingkungan kita. Kebersihan adalah tanggung jawab bersama.',
        variables: ['NAMA']
      }
    ];
  },

  saveWATemplates: async (templates: WAMessageTemplate[]): Promise<void> => {
    if (isAppwriteConfigured && COLLECTIONS.waTemplates) {
      try {
        // Simple sync: delete all and add all
        const response = await databases.listDocuments(DB_ID, COLLECTIONS.waTemplates, [
          Query.limit(100)
        ]);
        
        for (const doc of response.documents) {
          await databases.deleteDocument(DB_ID, COLLECTIONS.waTemplates, doc.$id);
        }
        
        for (const template of templates) {
          const { $id, $databaseId, $collectionId, $createdAt, $updatedAt, $permissions, ...data } = template as any;
          await databases.createDocument(DB_ID, COLLECTIONS.waTemplates, ID.unique(), data);
        }
      } catch (error) {
        console.error('Error saving WA templates to Appwrite:', error);
      }
    }
    localStorage.setItem('wa_templates', JSON.stringify(templates));
  },

  // Social Fund Settings
  getSocialFundSettings: async (): Promise<{ period: string; maxTimes: number }> => {
    if (isAppwriteConfigured && COLLECTIONS.socialFundSettings) {
      try {
        const response = await databases.listDocuments(DB_ID, COLLECTIONS.socialFundSettings, [
          Query.limit(1)
        ]);
        if (response.documents.length > 0) {
          return {
            period: response.documents[0].period,
            maxTimes: response.documents[0].maxTimes
          };
        }
      } catch (error) {
        console.error('Error fetching social fund settings from Appwrite:', error);
      }
    }
    const saved = localStorage.getItem('social_fund_settings');
    return saved ? JSON.parse(saved) : { period: 'Sebulan', maxTimes: 2 };
  },

  saveSocialFundSettings: async (settings: { period: string; maxTimes: number }): Promise<void> => {
    if (isAppwriteConfigured && COLLECTIONS.socialFundSettings) {
      try {
        const response = await databases.listDocuments(DB_ID, COLLECTIONS.socialFundSettings, [
          Query.limit(1)
        ]);
        if (response.documents.length > 0) {
          await databases.updateDocument(DB_ID, COLLECTIONS.socialFundSettings, response.documents[0].$id, settings);
        } else {
          await databases.createDocument(DB_ID, COLLECTIONS.socialFundSettings, ID.unique(), settings);
        }
      } catch (error) {
        console.error('Error saving social fund settings to Appwrite:', error);
      }
    }
    localStorage.setItem('social_fund_settings', JSON.stringify(settings));
  },

  // System Flags (e.g., humas_seeded)
  getSystemFlag: async (key: string): Promise<boolean> => {
    if (isAppwriteConfigured && COLLECTIONS.systemFlags) {
      try {
        const response = await databases.listDocuments(DB_ID, COLLECTIONS.systemFlags, [
          Query.equal('key', key),
          Query.limit(1)
        ]);
        if (response.documents.length > 0) {
          return response.documents[0].value;
        }
      } catch (error) {
        console.error(`Error fetching system flag ${key} from Appwrite:`, error);
      }
    }
    return localStorage.getItem(key) === 'true';
  },

  setSystemFlag: async (key: string, value: boolean): Promise<void> => {
    if (isAppwriteConfigured && COLLECTIONS.systemFlags) {
      try {
        const response = await databases.listDocuments(DB_ID, COLLECTIONS.systemFlags, [
          Query.equal('key', key),
          Query.limit(1)
        ]);
        if (response.documents.length > 0) {
          await databases.updateDocument(DB_ID, COLLECTIONS.systemFlags, response.documents[0].$id, { value });
        } else {
          await databases.createDocument(DB_ID, COLLECTIONS.systemFlags, ID.unique(), { key, value });
        }
      } catch (error) {
        console.error(`Error saving system flag ${key} to Appwrite:`, error);
      }
    }
    localStorage.setItem(key, value.toString());
  },
};

