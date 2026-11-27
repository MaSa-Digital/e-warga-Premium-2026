import React from 'react';
import { Letter, Resident, FamilyMember, SuratTemplate } from '../types';
import { buildLetterTokens, interpolateTemplate } from '../utils/letterTemplate';

interface LetterPreviewProps {
  letter: Partial<Letter>;
  resident?: Resident;
  member?: FamilyMember;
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
  sysConfig?: {
    kopSurat: string;
    namaRT: string;
    namaRW: string;
    kelurahan: string;
    kecamatan: string;
    kabupaten: string;
  };
  logoUrl?: string;
  signatureUrl?: string;
  template?: SuratTemplate;
  fieldData?: Record<string, string>;
}

const LetterPreview: React.FC<LetterPreviewProps> = ({ letter, resident, member, manualData, sysConfig, logoUrl, signatureUrl, template, fieldData }) => {
  const today = new Date();
  
  const getDirectDriveLink = (url: string) => {
    if (!url) return '';
    // Handle Google Drive file links
    const match = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
    if (match && match[1]) {
      return `https://lh3.googleusercontent.com/d/${match[1]}`;
    }
    return url;
  };

  const dateStr = today.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  const getRomanMonth = (month: number) => {
    const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
    return roman[month];
  };

  const referenceNumber = letter.referenceNumber || `001/RT011/${getRomanMonth(today.getMonth())}/${today.getFullYear()}`;

  const getLetterBody = () => {
    const type = letter.type?.toLowerCase() || '';
    const name = manualData?.nama || member?.nama || resident?.kepalaKeluarga || '................................';
    const nik = manualData?.nik || member?.nik || resident?.nik || '................................';
    const gender = manualData?.jenisKelamin || member?.jenisKelamin || resident?.jenisKelamin || '................................';
    const address = manualData?.alamat || (resident ? `Blok ${resident.blok} No. ${resident.noRumah}, RT.011/RW.008, Desa Sukaraya` : '................................');
    const birthInfo = (manualData?.tempatLahir && manualData?.tanggalLahir) ? `${manualData.tempatLahir}, ${manualData.tanggalLahir}` :
                      (member?.tempatLahir || resident?.tempatLahir) ? `${member?.tempatLahir || resident?.tempatLahir}, ${member?.tanggalLahir || resident?.tanggalLahir}` : '................................';
    const job = manualData?.pekerjaan || member?.pekerjaan || resident?.pekerjaan || '................................';

    const kelurahan = sysConfig?.kelurahan || 'Sukaraya';
    const kecamatan = sysConfig?.kecamatan || 'Karang Bahagia';

    if (template?.bodyTemplate) {
      const tokens = buildLetterTokens({
        manualData,
        resident,
        member,
        sysConfig,
        notes: letter.notes,
        referenceNumber,
        dateStr,
        fieldData,
      });
      const sanitized = interpolateTemplate(template.bodyTemplate, tokens);

      return <div className="text-sm" dangerouslySetInnerHTML={{ __html: sanitized }} />;
    }

    if (type.includes('kematian')) {
      return (
        <div className="space-y-4 text-sm">
          <p>Yang bertanda tangan di bawah ini, Ketua RT.011 Kelurahan/Desa {kelurahan}, Kecamatan {kecamatan}, dengan ini menerangkan bahwa:</p>
          <div className="grid grid-cols-[180px_10px_1fr] gap-y-2 ml-8">
            <span>Nama</span><span>:</span><span className="font-bold uppercase">{name}</span>
            <span>NIK</span><span>:</span><span>{nik}</span>
            <span>Jenis Kelamin</span><span>:</span><span>{gender}</span>
            <span>Alamat</span><span>:</span><span>{address}</span>
          </div>
          <p className="mt-4">Telah meninggal dunia pada:</p>
          <div className="grid grid-cols-[180px_10px_1fr] gap-y-2 ml-8">
            <span>Hari / Tanggal</span><span>:</span><span>................................</span>
            <span>Tempat</span><span>:</span><span>................................</span>
            <span>Penyebab</span><span>:</span><span>................................</span>
          </div>
          <p className="mt-4">Demikian surat keterangan ini dibuat untuk dapat dipergunakan sebagaimana mestinya.</p>
        </div>
      );
    }

    if (type.includes('pindah')) {
      return (
        <div className="space-y-4 text-sm">
          <p>Yang bertanda tangan di bawah ini, Ketua RT.011 Kelurahan/Desa {kelurahan}, Kecamatan {kecamatan}, dengan ini menerangkan bahwa:</p>
          <div className="grid grid-cols-[180px_10px_1fr] gap-y-2 ml-8">
            <span>Nama</span><span>:</span><span className="font-bold uppercase">{name}</span>
            <span>NIK</span><span>:</span><span>{nik}</span>
            <span>Alamat Asal</span><span>:</span><span>{address}</span>
          </div>
          <p className="mt-4">Akan pindah ke alamat:</p>
          <div className="grid grid-cols-[180px_10px_1fr] gap-y-2 ml-8">
            <span>Alamat Tujuan</span><span>:</span><span>................................</span>
            <span>Alasan Pindah</span><span>:</span><span>{letter.notes || '................................'}</span>
          </div>
          <p className="mt-4">Demikian surat keterangan ini dibuat untuk dapat dipergunakan sebagaimana mestinya.</p>
        </div>
      );
    }

    // Default template (Pengantar)
    return (
      <div className="space-y-4 text-sm">
        <p>Yang bertanda tangan di bawah ini, Ketua RT.011 Kelurahan/Desa {kelurahan}, Kecamatan {kecamatan}, dengan ini menerangkan bahwa:</p>
        
        <div className="grid grid-cols-[180px_10px_1fr] gap-y-2 ml-8">
          <span>Nama Lengkap</span><span>:</span><span className="font-bold uppercase">{name}</span>
          <span>NIK</span><span>:</span><span>{nik}</span>
          <span>Tempat, Tgl Lahir</span><span>:</span><span>{birthInfo}</span>
          <span>Jenis Kelamin</span><span>:</span><span>{gender}</span>
          <span>Pekerjaan</span><span>:</span><span>{job}</span>
          <span>Agama</span><span>:</span><span>{member?.agama || '................................'}</span>
          <span>Alamat</span><span>:</span><span>{address}</span>
        </div>

        <p className="mt-6">Orang tersebut di atas adalah benar warga kami yang bertempat tinggal di alamat tersebut dan memiliki kelakuan baik dalam kehidupan bermasyarakat.</p>
        
        <div className="grid grid-cols-[180px_10px_1fr] gap-y-2">
          <span>Keperluan</span><span>:</span><span className="font-bold italic">{letter.notes || '................................'}</span>
        </div>

        <p className="mt-6">Demikian surat keterangan ini dibuat dengan sebenarnya untuk dapat dipergunakan sebagaimana mestinya.</p>
      </div>
    );
  };

  return (
    <div className="bg-white shadow-lg mx-auto my-8 p-[2cm] w-[21cm] min-h-[29.7cm] text-black font-serif leading-relaxed border border-slate-200" id="letter-preview">
      {/* Header */}
      <div className="flex items-center border-b-4 border-black pb-4 mb-6">
        <img 
          src={getDirectDriveLink(logoUrl || 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e1/Logo_Kabupaten_Bekasi.png/480px-Logo_Kabupaten_Bekasi.png')} 
          alt="Logo Bekasi" 
          className="w-24 h-auto mr-6"
          referrerPolicy="no-referrer"
        />
        <div className="text-center flex-1">
          <h2 className="text-xl font-bold uppercase tracking-wide">Pemerintah {sysConfig?.kabupaten || 'Kabupaten Bekasi'}</h2>
          <h2 className="text-xl font-bold uppercase tracking-wide">Kecamatan {sysConfig?.kecamatan || 'Karang Bahagia'}</h2>
          <h2 className="text-xl font-bold uppercase tracking-wide">Kelurahan/Desa {sysConfig?.kelurahan || 'Sukaraya'}</h2>
          <h1 className="text-2xl font-bold uppercase tracking-widest mt-1">
            Rukun Tetangga 011 {sysConfig?.namaRW ? `/ RW ${sysConfig.namaRW}` : '/ RW 008'}
          </h1>
          <p className="text-xs italic mt-1">{sysConfig?.kopSurat || 'Jl. Lili Raya, RT.011/RW.008, Sukaraya, Karang Bahagia, Bekasi, Jawa Barat 17530'}</p>
        </div>
      </div>

      {/* Title */}
      <div className="text-center mb-8">
        <h3 className="text-lg font-bold uppercase underline decoration-2 underline-offset-4">
          {letter.type?.toUpperCase() || 'SURAT PENGANTAR'}
        </h3>
        <p className="text-md mt-1">Nomor: {referenceNumber}</p>
      </div>

      {/* Content */}
      {getLetterBody()}

      {/* Signature */}
      <div className="mt-16 flex justify-between">
        <div className="text-center">
          <p className="mb-20">Tanda Tangan Pemegang,</p>
          <p className="font-bold underline uppercase">{manualData?.nama || member?.nama || resident?.kepalaKeluarga || '(................................)'}</p>
        </div>
        <div className="text-center">
          <p>{sysConfig?.kabupaten ? sysConfig.kabupaten.replace('Kab. ', '').replace('Kota ', '') : 'Bekasi'}, {dateStr}</p>
          <p className="relative z-20">Ketua RT.011,</p>
          {signatureUrl ? (
            <div className="h-24 flex justify-center items-center relative z-10 -my-2">
              <img 
                src={getDirectDriveLink(signatureUrl)} 
                alt="Signature" 
                className="h-full w-auto mix-blend-multiply scale-[1.5] origin-center"
                referrerPolicy="no-referrer"
              />
            </div>
          ) : (
            <div className="h-24"></div>
          )}
          <p className="font-bold underline uppercase relative z-20">{sysConfig?.namaRT || 'Bpk. Ketua RT'}</p>
        </div>
      </div>
    </div>
  );
};

export default LetterPreview;
