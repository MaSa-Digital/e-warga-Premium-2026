import { Resident, DueRecord, DueTemplate, RumahDuesBatch, RumahDuesItem, Announcement, Activity, TrashSchedule, Transaction, KasGangRecord, WasteDeposit, GarbageSchedule, Letter, Suggestion, OrganizationMember, AppUser, MudikRecord, SecurityGuard, GuestBookEntry, Package, SocialFundRecord, Asset, AssetLoan, ActivityLog, WAGatewayConfig, WAMessageTemplate, WAMessageLog, AiConfig, AiModelOption, SuratTemplate, PanicAlert } from '../types';

const API_URL = import.meta.env.DEV ? '/api' : (import.meta.env.VITE_API_URL || '/api');
const TOKEN_KEY = 'ewarga_token';

let currentUserRole = 'warga';

function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

function authHeaders(): HeadersInit {
  const token = getToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function parseError(response: Response): Promise<string> {
  try {
    const body = await response.json();
    return body.error || response.statusText;
  } catch {
    return response.statusText;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...authHeaders(),
      ...(options.headers || {}),
    },
  });
  if (!response.ok) {
    throw new Error(await parseError(response));
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const sheetService = {
  useAppwrite: () => true,
  useApi: () => true,

  setRole: (role: string) => {
    currentUserRole = role;
  },

  setToken: (token: string | null) => {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  },

  getToken,

  loginAppwrite: async () => undefined,
  loginAppwriteWithEmail: async () => undefined,
  logoutAppwrite: async () => {
    sheetService.setToken(null);
  },
  checkAndSeedUsers: async () => undefined,

  login: async (slug: string, username: string, password: string) => {
    const result = await request<{ token: string; user: AppUser; tenant?: any }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ slug, username, password }),
    });
    sheetService.setToken(result.token);
    sheetService.setRole(result.user.role);
    return result;
  },

  registerUser: async (userData: any, residentData: any, slug?: string): Promise<void> => {
    await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ slug, userData, residentData }),
    });
  },

  verifyAdminPassword: async (password: string): Promise<boolean> => {
    const result = await request<{ valid: boolean }>('/auth/verify-admin', {
      method: 'POST',
      body: JSON.stringify({ password }),
    });
    return result.valid;
  },

  changePassword: async (oldPassword: string, newPassword: string): Promise<void> => {
    await request('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ oldPassword, newPassword }),
    });
  },

  completeOtpLogin: async (slug: string, phone: string) => {
    const result = await request<{ token: string; user: AppUser; tenant?: any }>('/auth/otp/complete', {
      method: 'POST',
      body: JSON.stringify({ slug, phone }),
    });
    sheetService.setToken(result.token);
    sheetService.setRole(result.user.role);
    return result;
  },

  fetchCollection: async <T>(collectionKey: string): Promise<T[]> => {
    return request<T[]>(`/${collectionKey}`);
  },

  addToCollection: async <T>(collectionKey: string, item: any): Promise<T> => {
    return request<T>(`/${collectionKey}`, {
      method: 'POST',
      body: JSON.stringify(item),
    });
  },

  bulkAddToCollection: async <T>(collectionKey: string, items: any[]): Promise<T[]> => {
    return request<T[]>(`/${collectionKey}/bulk`, {
      method: 'POST',
      body: JSON.stringify(items),
    });
  },

  updateInCollection: async <T>(collectionKey: string, item: any): Promise<T> => {
    return request<T>(`/${collectionKey}/${item.id}`, {
      method: 'PUT',
      body: JSON.stringify(item),
    });
  },

  deleteFromCollection: async (collectionKey: string, id: string): Promise<void> => {
    if (currentUserRole !== 'admin') {
      alert('Akses Ditolak: Hanya Admin yang dapat menghapus data.');
      throw new Error('Hanya Admin yang dapat menghapus data.');
    }
    await request(`/${collectionKey}/${id}`, { method: 'DELETE' });
  },

  getResidents: async (): Promise<Resident[]> => sheetService.fetchCollection<Resident>('residents'),
  addResident: async (resident: Resident) => sheetService.addToCollection('residents', resident),
  updateResident: async (resident: Resident) => sheetService.updateInCollection('residents', resident),
  deleteResident: async (id: string) => sheetService.deleteFromCollection('residents', id),
  verifyResident: async (id: string, approve: boolean) =>
    request<{ success: boolean; status: string; notify?: any }>(`/residents/${id}/verify`, {
      method: 'POST',
      body: JSON.stringify({ approve }),
    }),

  getDues: async (): Promise<DueRecord[]> => sheetService.fetchCollection<DueRecord>('dues'),
  addDue: async (due: DueRecord) => sheetService.addToCollection('dues', due),
  updateDue: async (due: DueRecord) => sheetService.updateInCollection('dues', due),
  deleteDue: async (id: string) => sheetService.deleteFromCollection('dues', id),

  generateDues: async (): Promise<{ created: number; skipped: number; details: string[] }> =>
    request('/dues/generate', { method: 'POST' }),

  getDueTemplates: async (): Promise<DueTemplate[]> => sheetService.fetchCollection<DueTemplate>('dueTemplates'),
  addDueTemplate: async (template: DueTemplate) => sheetService.addToCollection('dueTemplates', template),
  updateDueTemplate: async (template: DueTemplate) => sheetService.updateInCollection('dueTemplates', template),
  deleteDueTemplate: async (id: string) => sheetService.deleteFromCollection('dueTemplates', id),

  getRumahDuesBatches: async (): Promise<RumahDuesBatch[]> => sheetService.fetchCollection<RumahDuesBatch>('rumahDuesBatches'),
  addRumahDuesBatch: async (batch: RumahDuesBatch) => sheetService.addToCollection('rumahDuesBatches', batch),
  updateRumahDuesBatch: async (batch: RumahDuesBatch) => sheetService.updateInCollection('rumahDuesBatches', batch),
  deleteRumahDuesBatch: async (id: string) => sheetService.deleteFromCollection('rumahDuesBatches', id),

  getRumahDuesItems: async (): Promise<RumahDuesItem[]> => sheetService.fetchCollection<RumahDuesItem>('rumahDuesItems'),
  addRumahDuesItem: async (item: RumahDuesItem) => sheetService.addToCollection('rumahDuesItems', item),
  updateRumahDuesItem: async (item: RumahDuesItem) => sheetService.updateInCollection('rumahDuesItems', item),
  deleteRumahDuesItem: async (id: string) => sheetService.deleteFromCollection('rumahDuesItems', id),
  bulkAddRumahDuesItems: async (items: RumahDuesItem[]) => sheetService.bulkAddToCollection<RumahDuesItem>('rumahDuesItems', items),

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

  getSuratTemplates: async (): Promise<SuratTemplate[]> => sheetService.fetchCollection<SuratTemplate>('suratTemplates'),
  addSuratTemplate: async (template: SuratTemplate) => sheetService.addToCollection('suratTemplates', template),
  updateSuratTemplate: async (template: SuratTemplate) => sheetService.updateInCollection('suratTemplates', template),
  deleteSuratTemplate: async (id: string) => sheetService.deleteFromCollection('suratTemplates', id),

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

  getAssetLoans: async (): Promise<AssetLoan[]> => sheetService.fetchCollection<AssetLoan>('assetLoans'),
  addAssetLoan: async (loan: Omit<AssetLoan, 'id'>) => sheetService.addToCollection('assetLoans', loan),
  updateAssetLoan: async (loan: AssetLoan) => sheetService.updateInCollection('assetLoans', loan),
  deleteAssetLoan: async (id: string) => sheetService.deleteFromCollection('assetLoans', id),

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
      timestamp: new Date().toISOString(),
    };
    try {
      await sheetService.addToCollection('activityLogs', log);
    } catch (error) {
      console.error('Error adding to activityLogs:', error);
    }
  },

  getTrashSchedule: async (): Promise<TrashSchedule[]> => {
    return sheetService.fetchCollection<TrashSchedule>('trashSchedules');
  },

  getTenantProfile: async (): Promise<any> => {
    return request<any>('/settings/tenant-profile');
  },

  saveTenantProfile: async (data: any): Promise<any> => {
    return request<any>('/settings/tenant-profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  getWAConfig: async (): Promise<WAGatewayConfig> => {
    return request<WAGatewayConfig>('/settings/wa-config');
  },

  saveWAConfig: async (config: WAGatewayConfig): Promise<void> => {
    await request('/settings/wa-config', {
      method: 'PUT',
      body: JSON.stringify(config),
    });
  },

  getWATemplates: async (): Promise<WAMessageTemplate[]> => {
    return request<WAMessageTemplate[]>('/settings/wa-templates');
  },

  saveWATemplates: async (templates: WAMessageTemplate[]): Promise<void> => {
    await request('/settings/wa-templates', {
      method: 'PUT',
      body: JSON.stringify(templates),
    });
  },

  getSocialFundSettings: async (): Promise<{ period: string; maxTimes: number }> => {
    return request('/settings/social-fund-settings');
  },

  saveSocialFundSettings: async (settings: { period: string; maxTimes: number }): Promise<void> => {
    await request('/settings/social-fund-settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
  },

  getSystemFlag: async (key: string): Promise<boolean> => {
    const result = await request<{ value: boolean }>(`/settings/system-flags/${key}`);
    return result.value;
  },

  setSystemFlag: async (key: string, value: boolean): Promise<void> => {
    await request(`/settings/system-flags/${key}`, {
      method: 'PUT',
      body: JSON.stringify({ value }),
    });
  },

  getAiConfig: async (): Promise<AiConfig> => {
    return request<AiConfig>('/settings/ai-config');
  },

  saveAiConfig: async (config: AiConfig): Promise<AiConfig> => {
    return request<AiConfig>('/settings/ai-config', {
      method: 'PUT',
      body: JSON.stringify(config),
    });
  },

  testAiConfig: async (config?: Partial<AiConfig>): Promise<{ success: boolean; message: string }> => {
    return request<{ success: boolean; message: string }>('/settings/ai-config/test', {
      method: 'POST',
      body: JSON.stringify(config || {}),
    });
  },

  getAiModels: async (): Promise<AiModelOption[]> => {
    return request<AiModelOption[]>('/settings/ai-models');
  },

  triggerPanic: async (payload: {
    latitude?: number | null;
    longitude?: number | null;
    accuracy?: number | null;
    phone?: string;
    message?: string;
  }): Promise<PanicAlert> => {
    return request<PanicAlert>('/panic', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getPanicAlerts: async (status?: string): Promise<PanicAlert[]> => {
    const query = status ? `?status=${encodeURIComponent(status)}` : '';
    return request<PanicAlert[]>(`/panic${query}`);
  },

  acknowledgePanic: async (id: string): Promise<PanicAlert> => {
    return request<PanicAlert>(`/panic/${id}/acknowledge`, { method: 'POST' });
  },

  resolvePanic: async (id: string, notes?: string): Promise<PanicAlert> => {
    return request<PanicAlert>(`/panic/${id}/resolve`, {
      method: 'POST',
      body: JSON.stringify({ notes: notes || '' }),
    });
  },
};
