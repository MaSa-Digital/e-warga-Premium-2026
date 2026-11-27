import { prisma } from './prisma.js';

export type OcrDocType = 'ktp' | 'kk';

export type OcrMember = {
  nik: string;
  nama: string;
  jenisKelamin: 'Laki-Laki' | 'Perempuan';
  tempatLahir: string;
  tanggalLahir: string;
  agama: string;
  pendidikan: string;
  pekerjaan: string;
  statusPerkawinan: string;
  peran: 'Kepala Keluarga' | 'Istri' | 'Anak' | 'Anggota';
};

export type OcrResult = {
  documentType: 'KTP' | 'KK';
  noKK: string;
  nik: string;
  nama: string;
  kepalaKeluarga: string;
  tempatLahir: string;
  tanggalLahir: string;
  jenisKelamin: 'Laki-Laki' | 'Perempuan';
  alamat: string;
  blok: string;
  noRumah: string;
  rt: string;
  rw: string;
  kelurahan: string;
  kecamatan: string;
  kota: string;
  provinsi: string;
  agama: string;
  statusPerkawinan: string;
  pekerjaan: string;
  pendidikan: string;
  members: OcrMember[];
};

const KTP_PROMPT = `Anda ahli membaca e-KTP Indonesia. Baca gambar KTP dan kembalikan JSON saja, tanpa markdown.
Pahami layout KTP: NIK 16 digit di atas, lalu Nama, Tempat/Tgl Lahir, Jenis kelamin, Alamat, RT/RW, Kel/Desa, Kecamatan, Agama, Status Perkawinan, Pekerjaan, Kewarganegaraan.
Tanggal lahir harus YYYY-MM-DD. RT/RW 3 digit (contoh 001). Jenis kelamin hanya "Laki-Laki" atau "Perempuan".
Jika suatu field tidak terbaca, isi string kosong.
Schema:
{"documentType":"KTP","nik":"","nama":"","tempatLahir":"","tanggalLahir":"","jenisKelamin":"Laki-Laki","alamat":"","rt":"","rw":"","kelurahan":"","kecamatan":"","kota":"","provinsi":"","agama":"","statusPerkawinan":"","pekerjaan":"","blok":"","noRumah":""}`;

const KK_PROMPT = `Anda ahli membaca Kartu Keluarga (KK) Indonesia. Baca gambar KK dan kembalikan JSON saja, tanpa markdown.
Pahami format KK: Nomor KK 16 digit, Nama Kepala Keluarga, Alamat, RT/RW, Desa/Kelurahan, Kecamatan, Kabupaten/Kota, Provinsi, lalu tabel anggota (NIK, Nama, Jenis Kelamin, Tempat Lahir, Tanggal Lahir, Agama, Pendidikan, Jenis Pekerjaan, Status Perkawinan, Status Hubungan dalam Keluarga).
Tanggal lahir YYYY-MM-DD. RT/RW 3 digit. jenisKelamin hanya "Laki-Laki" atau "Perempuan".
peran anggota harus salah satu: "Kepala Keluarga", "Istri", "Anak", "Anggota".
Jika field tidak terbaca, isi string kosong atau array kosong.
Schema:
{"documentType":"KK","noKK":"","kepalaKeluarga":"","alamat":"","rt":"","rw":"","kelurahan":"","kecamatan":"","kota":"","provinsi":"","blok":"","noRumah":"","members":[{"nik":"","nama":"","jenisKelamin":"Laki-Laki","tempatLahir":"","tanggalLahir":"","agama":"","pendidikan":"","pekerjaan":"","statusPerkawinan":"","peran":"Kepala Keluarga"}]}`;

function padRtRw(value: string) {
  const digits = String(value || '').replace(/\D/g, '');
  if (!digits) return '';
  return digits.padStart(3, '0').slice(-3);
}

function toIsoDate(value: string) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const slash = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (slash) {
    return `${slash[3]}-${slash[2].padStart(2, '0')}-${slash[1].padStart(2, '0')}`;
  }
  const months: Record<string, string> = {
    januari: '01', februari: '02', maret: '03', april: '04', mei: '05', juni: '06',
    juli: '07', agustus: '08', september: '09', oktober: '10', november: '11', desember: '12',
  };
  const named = raw.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
  if (named) {
    const month = months[named[2].toLowerCase()];
    if (month) return `${named[3]}-${month}-${named[1].padStart(2, '0')}`;
  }
  return '';
}

function mapGender(value: string): 'Laki-Laki' | 'Perempuan' {
  const v = String(value || '').toLowerCase();
  if (v.startsWith('p') || v.includes('perempuan') || v.includes('wanita')) return 'Perempuan';
  return 'Laki-Laki';
}

function mapPeran(value: string): OcrMember['peran'] {
  const v = String(value || '').toLowerCase();
  if (v.includes('kepala')) return 'Kepala Keluarga';
  if (v.includes('istri') || v.includes('suami')) return v.includes('suami') ? 'Kepala Keluarga' : 'Istri';
  if (v.includes('anak')) return 'Anak';
  return 'Anggota';
}

function mapAgama(value: string) {
  const v = String(value || '').toLowerCase();
  if (v.includes('kristen') || v.includes('protestan')) return 'Kristen';
  if (v.includes('katolik')) return 'Katolik';
  if (v.includes('hindu')) return 'Hindu';
  if (v.includes('buddha') || v.includes('budha')) return 'Buddha';
  if (v.includes('konghucu')) return 'Konghucu';
  if (v.includes('islam')) return 'Islam';
  return value || 'Islam';
}

function mapMarriage(value: string) {
  const v = String(value || '').toLowerCase();
  if (v.includes('belum')) return 'Belum Kawin';
  if (v.includes('cerai hidup')) return 'Cerai Hidup';
  if (v.includes('cerai mati')) return 'Cerai Mati';
  if (v.includes('janda')) return 'Janda';
  if (v.includes('duda')) return 'Duda';
  if (v.includes('kawin') || v.includes('menikah')) return 'Kawin';
  return value || 'Kawin';
}

function mapEducation(value: string) {
  const v = String(value || '').toUpperCase();
  if (!v) return 'SLTA';
  if (v.includes('TIDAK') || v.includes('BELUM SEKOLAH')) return 'Belum Sekolah';
  if (v.includes('TK')) return 'TK';
  if (v.includes('SD')) return 'SD';
  if (v.includes('SLTP') || v.includes('SMP')) return 'SLTP';
  if (v.includes('SLTA') || v.includes('SMA') || v.includes('SMK')) return 'SLTA';
  if (v.includes('D3') || v.includes('DIPLOMA III') || v.includes('DIPLOMA I')) return 'D3';
  if (v.includes('S3') || v.includes('STRATA III')) return 'S3';
  if (v.includes('S2') || v.includes('STRATA II')) return 'S2';
  if (v.includes('S1') || v.includes('STRATA I') || v.includes('DIPLOMA IV')) return 'S1';
  return 'SLTA';
}

function parseHouse(alamat: string, blok: string, noRumah: string) {
  const text = `${alamat || ''} ${blok || ''} ${noRumah || ''}`;
  return {
    blok: blok || text.match(/blok\s*([A-Za-z0-9-]+)/i)?.[1] || '',
    noRumah: noRumah || text.match(/(?:no|nomor)\.?\s*([0-9A-Za-z]+)/i)?.[1] || '',
  };
}

function normalizeMember(raw: any): OcrMember {
  return {
    nik: String(raw?.nik || '').replace(/\D/g, '').slice(0, 16),
    nama: String(raw?.nama || '').trim(),
    jenisKelamin: mapGender(raw?.jenisKelamin),
    tempatLahir: String(raw?.tempatLahir || '').trim(),
    tanggalLahir: toIsoDate(String(raw?.tanggalLahir || '')),
    agama: mapAgama(raw?.agama),
    pendidikan: mapEducation(raw?.pendidikan),
    pekerjaan: String(raw?.pekerjaan || '').trim(),
    statusPerkawinan: mapMarriage(raw?.statusPerkawinan),
    peran: mapPeran(raw?.peran),
  };
}

export function normalizeOcr(raw: any, type: OcrDocType): OcrResult {
  const house = parseHouse(raw?.alamat, raw?.blok, raw?.noRumah);
  const members = Array.isArray(raw?.members) ? raw.members.map(normalizeMember).filter((m: OcrMember) => m.nama || m.nik) : [];
  return {
    documentType: type === 'kk' ? 'KK' : 'KTP',
    noKK: String(raw?.noKK || '').replace(/\D/g, '').slice(0, 16),
    nik: String(raw?.nik || '').replace(/\D/g, '').slice(0, 16),
    nama: String(raw?.nama || raw?.kepalaKeluarga || '').trim(),
    kepalaKeluarga: String(raw?.kepalaKeluarga || raw?.nama || '').trim(),
    tempatLahir: String(raw?.tempatLahir || '').trim(),
    tanggalLahir: toIsoDate(String(raw?.tanggalLahir || '')),
    jenisKelamin: mapGender(raw?.jenisKelamin),
    alamat: String(raw?.alamat || '').trim(),
    blok: house.blok,
    noRumah: house.noRumah,
    rt: padRtRw(raw?.rt),
    rw: padRtRw(raw?.rw),
    kelurahan: String(raw?.kelurahan || '').trim(),
    kecamatan: String(raw?.kecamatan || '').trim(),
    kota: String(raw?.kota || '').trim(),
    provinsi: String(raw?.provinsi || '').trim(),
    agama: mapAgama(raw?.agama),
    statusPerkawinan: mapMarriage(raw?.statusPerkawinan),
    pekerjaan: String(raw?.pekerjaan || '').trim(),
    pendidikan: mapEducation(raw?.pendidikan),
    members,
  };
}

function extractJson(text: string) {
  const cleaned = text.replace(/```json|```/g, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start < 0 || end < start) throw new Error('Hasil OCR tidak berupa JSON.');
  return JSON.parse(cleaned.slice(start, end + 1));
}

export async function readIdentityDocument(input: {
  type: OcrDocType;
  mimeType: string;
  imageBase64: string;
  tenantId?: string;
}): Promise<OcrResult> {
  let apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
  let selectedModel = 'gemini-2.5-flash';

  if (input.tenantId) {
    try {
      const aiConfig = await prisma.aiConfig.findUnique({ where: { tenantId: input.tenantId } });
      if (aiConfig) {
        if (aiConfig.isEnabled === false) {
          throw new Error('Fitur AI (OCR) dinonaktifkan di Pengaturan Admin.');
        }
        if (aiConfig.apiKey) {
          apiKey = aiConfig.apiKey;
        }
        if (aiConfig.model) {
          selectedModel = aiConfig.model;
        }
      }
    } catch (err: any) {
      if (err.message?.includes('dinonaktifkan')) throw err;
      console.warn('Failed to load tenant AiConfig, using fallback env key:', err);
    }
  }

  if (!apiKey) {
    throw new Error('Gemini API Key belum dikonfigurasi di Pengaturan Admin atau .env server.');
  }

  const candidateModels = Array.from(new Set([selectedModel, 'gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash']));
  let lastError = 'Gagal membaca dokumen.';

  for (const model of candidateModels) {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: input.type === 'kk' ? KK_PROMPT : KTP_PROMPT },
                { inlineData: { mimeType: input.mimeType || 'image/jpeg', data: input.imageBase64 } },
              ],
            },
          ],
          generationConfig: { temperature: 0.1, responseMimeType: 'application/json' },
        }),
      }
    );
    const body = (await response.json()) as any;
    if (!response.ok) {
      lastError = body?.error?.message || lastError;
      continue;
    }
    const text = body?.candidates?.[0]?.content?.parts?.map((p: any) => p.text).join('') || '';
    if (!text) {
      lastError = 'Model tidak mengembalikan teks OCR.';
      continue;
    }
    return normalizeOcr(extractJson(text), input.type);
  }

  throw new Error(lastError);
}
