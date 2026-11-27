import DOMPurify from 'dompurify';
import { Resident, FamilyMember } from '../types';

export interface LetterTokenParams {
  manualData?: {
    nik: string;
    nama: string;
    tempatLahir: string;
    tanggalLahir: string;
    jenisKelamin: string;
    pekerjaan: string;
    alamat: string;
    blok: string;
    noRumah: string;
  };
  resident?: Resident;
  member?: FamilyMember;
  sysConfig?: {
    kelurahan: string;
    kecamatan: string;
  };
  notes?: string;
  referenceNumber: string;
  dateStr: string;
  fieldData?: Record<string, string>;
}

const PLACEHOLDER = '................................';

export function buildLetterTokens(params: LetterTokenParams): Record<string, string> {
  const { manualData, resident, member, sysConfig, notes, referenceNumber, dateStr, fieldData } = params;

  const name = manualData?.nama || member?.nama || resident?.kepalaKeluarga || PLACEHOLDER;
  const nik = manualData?.nik || member?.nik || resident?.nik || PLACEHOLDER;
  const gender = manualData?.jenisKelamin || member?.jenisKelamin || resident?.jenisKelamin || PLACEHOLDER;
  const address = manualData?.alamat || (resident ? `Blok ${resident.blok} No. ${resident.noRumah}, RT.011/RW.008, Desa Sukaraya` : PLACEHOLDER);
  const tempatLahir = manualData?.tempatLahir || member?.tempatLahir || resident?.tempatLahir || '';
  const tanggalLahir = manualData?.tanggalLahir || member?.tanggalLahir || resident?.tanggalLahir || '';
  const birthInfo = tempatLahir && tanggalLahir ? `${tempatLahir}, ${tanggalLahir}` : PLACEHOLDER;
  const job = manualData?.pekerjaan || member?.pekerjaan || resident?.pekerjaan || PLACEHOLDER;

  return {
    NAMA: name,
    NIK: nik,
    TTL: birthInfo,
    TEMPAT_LAHIR: tempatLahir || PLACEHOLDER,
    TANGGAL_LAHIR: tanggalLahir || PLACEHOLDER,
    JENIS_KELAMIN: gender,
    PEKERJAAN: job,
    ALAMAT: address,
    BLOK: manualData?.blok || resident?.blok || PLACEHOLDER,
    NO_RUMAH: manualData?.noRumah || resident?.noRumah || PLACEHOLDER,
    KEPERLUAN: notes || PLACEHOLDER,
    NOMOR_SURAT: referenceNumber,
    TANGGAL_SURAT: dateStr,
    KELURAHAN: sysConfig?.kelurahan || 'Sukaraya',
    KECAMATAN: sysConfig?.kecamatan || 'Karang Bahagia',
    ...(fieldData || {}),
  };
}

export function interpolateTemplate(bodyTemplate: string, tokens: Record<string, string>): string {
  const interpolated = bodyTemplate.replace(/\[([A-Z0-9_]+)\]/g, (match, key) => {
    const value = tokens[key];
    return value !== undefined && value !== '' ? value : match;
  });
  return DOMPurify.sanitize(interpolated);
}
