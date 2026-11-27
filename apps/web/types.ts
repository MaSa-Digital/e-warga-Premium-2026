
export interface FamilyMember {
  nik: string;
  nama: string;
  peran: 'Kepala Keluarga' | 'Istri' | 'Anak' | 'Anggota';
  jenisKelamin: 'Laki-Laki' | 'Perempuan';
  agama: string;
  tempatLahir: string;
  tanggalLahir: string;
  pendidikan: string;
  pekerjaan: string;
  statusPerkawinan: string;
  noWhatsapp: string;
  status?: 'Aktif' | 'Meninggal' | 'Pindah';
  isPetugas?: boolean;
}

export interface Resident {
  id: string;
  noKK: string;
  statusKK: string;
  statusRumah: string;
  
  // Address
  alamat: string;
  blok: string;
  noRumah: string;
  rt: string;
  rw: string;
  kelurahan: string;
  kecamatan: string;
  kota: string;
  provinsi: string;
  gang?: string; // Optional, kept for backward compatibility if needed
  latitude?: number;
  longitude?: number;

  // Derived/Primary Contact
  kepalaKeluarga: string;
  nik?: string;
  nama?: string;
  tempatLahir?: string;
  tanggalLahir?: string;
  pekerjaan?: string;
  jenisKelamin?: string;
  members: FamilyMember[];
  noWhatsapp: string;
  email?: string;
  status: 'Aktif' | 'Pindah' | 'Meninggal' | 'Menunggu Verifikasi' | 'requested' | 'rejected' | '0';
}

export interface DueRecord {
  id: string;
  residentId: string;
  // Manual entries still use 'Bulanan'/'Gang'/'Sampah', but bills the scheduler generates carry
  // the originating Master Iuran / Iuran per Rumah item's own name (e.g. "Iuran Keamanan"), so
  // this is a free-form string rather than a closed union.
  type: string;
  month: number;
  year: number;
  amount: number;
  status: 'Lunas' | 'Belum';
  date: string;
  // Present only on scheduler-generated bills (see apps/api duesGenerator.ts) — absent on
  // manually-entered ones.
  sourceType?: 'template' | 'rumah' | null;
  sourceId?: string | null;
  periodKey?: string | null;
  keterangan?: string | null;
}

export interface DueTemplate {
  id: string;
  nama: string;
  periode: 'Pekanan' | 'Bulanan' | 'Tahunan';
  jenisTagihan: 'Per Orang' | 'Per KK' | 'Per Rumah';
  nominal: number;
  keterangan?: string;
  isActive: boolean;
  // Jadwal penagihan otomatis — field yang relevan tergantung `periode`. Nilai `null` berarti
  // field ini sengaja dikosongkan karena tidak relevan untuk periode yang sedang dipilih.
  hariPekanan?: 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu' | 'Minggu' | null; // periode: Pekanan
  tanggalPenagihan?: number | null; // 1-31, periode: Bulanan atau Tahunan
  bulanPenagihan?: number | null; // 1-12, periode: Tahunan
}

// A named, recurring group of per-house dues whose total is itemized/variable per house (e.g.
// "Iuran Keamanan & Parkir" where a house with a car+motorcycle pays more than one with none) —
// unlike DueTemplate's single flat nominal, each house gets its own RumahDuesItem line.
export interface RumahDuesBatch {
  id: string;
  nama: string;
  periode: 'Pekanan' | 'Bulanan' | 'Tahunan';
  isActive: boolean;
  hariPekanan?: 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu' | 'Minggu' | null;
  tanggalPenagihan?: number | null;
  bulanPenagihan?: number | null;
}

export interface RumahDuesItem {
  id: string;
  batchId: string;
  residentId?: string;
  alamat: string;
  blok: string;
  noRumah: string;
  pic: string; // penanggung jawab/kontak tagihan — default kepala keluarga, bisa diganti manual (kost/kontrakan)
  deskripsi: string; // bebas, misal "Parkir mobil + motor" atau "Iuran 2 KK"
  nominal: number;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  date: string;
  category: 'Urgent' | 'Info' | 'Kegiatan';
  showOnDashboard: boolean;
}

export interface Activity {
  id: string;
  name: string;
  date: string;
  time: string;
  location: string;
  description: string;
}

export interface TrashSchedule {
  day: string;
  type: string;
  time: string;
}

export interface Transaction {
  id: string;
  date: string;
  description: string;
  amount: number;
  type: 'Masuk' | 'Keluar';
  category: string;
  unitPrice?: number;
  quantity?: number;
  paymentMethod: 'Tunai' | 'Transfer';
  notes?: string;
}

export interface KasGangRecord extends Transaction {
  gangName: string;
}

export interface WasteDeposit {
  id: string;
  residentId: string;
  date: string;
  transactionType: 'Pemasukan' | 'Pengeluaran';
  paymentMethod: 'Tunai' | 'Transfer';
  wasteType: string;
  description: string;
  weight: number; // in kg
  pricePerKg: number;
  totalValue: number;
  gang?: string;
}

export interface GarbageSchedule {
  id: string;
  date: string;
  time: string;
  gang: string[];
  notes: string;
}

export interface Letter {
  id: string;
  residentId: string;
  residentName: string;
  type: string;
  date: string;
  status: 'Pending' | 'Disetujui' | 'Ditolak';
  notes: string;
  referenceNumber: string;
  templateId?: string;
  fieldData?: Record<string, string>;
  renderedBody?: string;
  reviewNote?: string;
  reviewedBy?: string;
  reviewedAt?: string;
}

export interface SuratTemplateField {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'date' | 'number' | 'select';
  required?: boolean;
  options?: string[];
}

export interface SuratTemplate {
  id: string;
  nama: string;
  fields: SuratTemplateField[];
  bodyTemplate: string;
  isActive: boolean;
  urutan?: number;
}

export interface Suggestion {
  id: string;
  residentId?: string;
  name: string;
  date: string;
  subject: string;
  content: string;
  status: 'Pending' | 'Read' | 'Responded';
}

export interface OrganizationMember {
  id: string;
  position: string;
  name: string;
  period: string;
  photo?: string;
  order: number;
}

export interface AppUser {
  id: string;
  username: string;
  email?: string;
  password?: string; // omitted in list responses
  role: 'admin' | 'petugas' | 'staff' | 'bendahara' | 'sekertaris' | 'satpam' | 'warga';
  allowedMenus: string[]; // List of menu paths or names
  name: string;
  residentId?: string;
  noKK?: string;
  tenantId?: string;
  tenantSlug?: string;
  tenantName?: string;
  tenantPlanId?: string;
  tenantPlanCode?: 'starter' | 'premium' | 'bisnis';
  tenantPlanName?: string;
  tenantPlanMenuKeys?: string[];
}

export interface Tenant {
  id: string;
  slug: string;
  name: string;
  status: 'pending_payment' | 'active' | 'suspended' | 'expired' | string;
  planId: string;
  planCode?: string | null;
  planName?: string | null;
  paidUntil?: string | null;
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string;
  perumahan: string;
  rt: string;
  rw: string;
  kelurahan: string;
  kecamatan: string;
  kota: string;
  provinsi: string;
  createdAt: string;
  updatedAt: string;
}

export interface Plan {
  id: string;
  code: string;
  name: string;
  description: string;
  price: number;
  period: string;
  maxHouseholds: number;
  features: string[];
  menuKeys: string[];
  isActive: boolean;
  highlight: boolean;
  sortOrder: number;
}

export interface PlatformAdmin {
  id: string;
  username: string;
  name: string;
  email?: string | null;
}

export interface MenuPermission {
  id: string;
  key: string;
  name: string;
  description: string;
  category: string;
  sortOrder: number;
}

export interface PlatformAuditLog {
  id: string;
  adminId: string;
  adminUsername: string;
  action: string;
  targetType: string;
  targetId: string;
  description: string;
  metadata?: unknown;
  createdAt: string;
}

export interface MudikRecord {
  id: string;
  residentId?: string;
  residentName?: string;
  alamat?: string;
  blok?: string;
  noRumah?: string;
  gang?: string;
  startDate: string;
  endDate: string;
  departureDate?: string; // For backward compatibility
  returnDate?: string;    // For backward compatibility
  destination: string;
  emergencyContact: string;
  status: string; // Changed from union to string for more flexibility
  notes: string;
  transportation?: string;
  reportedAt?: string;
  reportedBy?: string;
}

export interface SecurityGuard {
  id: string;
  name: string;
  shift: 'Pagi' | 'Siang' | 'Malam';
  date: string;
  location: string;
  notes: string;
  photo?: string;
  whatsapp?: string;
}

export interface GuestBookEntry {
  id: string;
  name: string;
  visitDate: string;
  visitTime: string;
  purpose: string;
  hostResidentId?: string;
  hostName?: string;
  vehicleNumber?: string;
  photo?: string;
  status?: 'Sedang di dalam' | 'Checkout' | 'Menginap';
  type?: 'Tamu' | 'Keluarga' | 'Kurir' | 'Pekerja' | 'Lainnya';
  checkoutDate?: string;
  checkoutTime?: string;
}

export interface Package {
  id: string;
  recipientResidentId: string;
  courier: string;
  arrivalDate: string;
  arrivalTime: string;
  status: 'Diterima Satpam' | 'Diambil Warga';
  pickupDate?: string;
  photo?: string;
  receivedBy?: string;
}

export interface Asset {
  id: string;
  name: string;
  category: 'Elektronik' | 'Peralatan' | 'Infrastruktur' | 'Mabel' | 'Lainnya';
  condition: 'Baik' | 'Rusak Ringan' | 'Rusak Berat' | 'Hilang';
  location: string;
  purchaseDate: string;
  purchasePrice: number;
  quantity: number;
  responsiblePerson: string;
  ownerType: 'RT' | 'Gang';
  gangName?: string;
  notes?: string;
  imageUrl?: string;
}

export interface AssetLoan {
  id: string;
  assetId: string;
  assetName: string;
  residentId: string;
  residentName: string;
  loanDate: string;
  expectedReturnDate: string;
  actualReturnDate?: string;
  status: 'Dipinjam' | 'Dikembalikan' | 'Terlambat';
  purpose: string;
  quantity: number;
  ownerType: 'RT' | 'Gang';
  notes?: string;
}

export interface SocialFundRecord {
  id: string;
  residentId: string;
  residentName: string;
  blok?: string;
  noRumah?: string;
  noKK?: string;
  date: string;
  amount: number;
  category: 'Kematian' | 'Sakit' | 'Bencana' | 'Lainnya';
  description: string;
  notes?: string;
  kasTransactionId?: string;
}

export interface ActivityLog {
  id: string;
  action: string;
  module: string;
  description: string;
  user: string;
  timestamp: string;
}

export interface WAGatewayConfig {
  id: string;
  provider: 'Fonnte' | 'Wablas' | 'Custom';
  apiKey: string;
  senderNumber: string;
  status: 'Connected' | 'Disconnected';
  updatedAt: string;
  dueDate?: string;
}

export interface WAMessageTemplate {
  id: string;
  name: string;
  category: 'Tagihan' | 'Informasi' | 'Undangan' | 'Lainnya';
  content: string;
  variables: string[];
}

export interface WAMessageLog {
  id: string;
  recipientNumber: string;
  recipientName: string;
  message: string;
  status: 'Sent' | 'Failed' | 'Pending';
  timestamp: string;
  type: 'Broadcast' | 'Manual' | 'Reminder';
  error?: string;
}

export interface AiConfig {
  provider: string;
  apiKey: string;
  model: string;
  isEnabled: boolean;
  hasKey?: boolean;
  isGlobalFallback?: boolean;
}

export interface AiModelOption {
  id: string;
  name: string;
}

export type PanicAlertStatus = 'active' | 'acknowledged' | 'resolved';

export interface PanicAlert {
  id: string;
  userId: string;
  userName: string;
  userRole: string;
  residentId?: string | null;
  phone?: string;
  address?: string;
  blok?: string;
  noRumah?: string;
  latitude?: number | null;
  longitude?: number | null;
  accuracy?: number | null;
  message: string;
  status: PanicAlertStatus;
  acknowledgedBy?: string | null;
  acknowledgedAt?: string | null;
  resolvedBy?: string | null;
  resolvedAt?: string | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  refreshed?: boolean;
}
