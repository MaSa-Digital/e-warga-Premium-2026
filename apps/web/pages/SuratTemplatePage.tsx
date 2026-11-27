import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { sheetService } from '../services/sheetService';
import { SuratTemplate, SuratTemplateField } from '../types';
import { useProfile } from '../context/ProfileContext';
import { useAdminConfirm } from '../hooks/useAdminConfirm';
import AdminPasswordModal from '../components/AdminPasswordModal';
import RichTextEditor from '../components/RichTextEditor';
import LetterPreview from '../components/LetterPreview';
import {
  ArrowLeft, Plus, Pencil, Trash2, ToggleLeft, ToggleRight, X, Maximize2,
  FileText, Sparkles, ListChecks, PenSquare, Info
} from 'lucide-react';

const FIELD_TYPE_OPTIONS: SuratTemplateField['type'][] = ['text', 'textarea', 'date', 'number', 'select'];

const FIELD_TYPE_LABELS: Record<SuratTemplateField['type'], string> = {
  text: 'Teks singkat',
  textarea: 'Teks panjang',
  date: 'Tanggal',
  number: 'Angka',
  select: 'Pilihan',
};

const COMMON_TOKENS = [
  { key: 'NAMA', label: 'Nama Lengkap' },
  { key: 'NIK', label: 'NIK' },
  { key: 'TTL', label: 'Tempat, Tanggal Lahir' },
  { key: 'TEMPAT_LAHIR', label: 'Tempat Lahir' },
  { key: 'TANGGAL_LAHIR', label: 'Tanggal Lahir' },
  { key: 'JENIS_KELAMIN', label: 'Jenis Kelamin' },
  { key: 'PEKERJAAN', label: 'Pekerjaan' },
  { key: 'ALAMAT', label: 'Alamat' },
  { key: 'BLOK', label: 'Blok' },
  { key: 'NO_RUMAH', label: 'Nomor Rumah' },
  { key: 'KEPERLUAN', label: 'Keperluan' },
  { key: 'NOMOR_SURAT', label: 'Nomor Surat' },
  { key: 'TANGGAL_SURAT', label: 'Tanggal Surat' },
  { key: 'KELURAHAN', label: 'Kelurahan' },
  { key: 'KECAMATAN', label: 'Kecamatan' },
];

const SAMPLE_MANUAL_DATA = {
  nik: '3201xxxxxxxxxxxx',
  nama: 'Budi Santoso',
  tempatLahir: 'Bekasi',
  tanggalLahir: '1990-01-01',
  jenisKelamin: 'Laki-laki',
  pekerjaan: 'Karyawan Swasta',
  alamat: 'Perum. Puri Nirwana Residences',
  blok: 'A',
  noRumah: '12',
};

const EMPTY_FORM: Partial<SuratTemplate> = {
  nama: '',
  fields: [],
  bodyTemplate: '',
  isActive: true,
};

function slugifyKey(label: string, existing: string[]): string {
  let base = label
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'FIELD';
  let key = base;
  let i = 2;
  while (existing.includes(key)) {
    key = `${base}_${i}`;
    i += 1;
  }
  return key;
}

function sampleValueFor(field: SuratTemplateField): string {
  if (field.type === 'select') return field.options?.[0] || 'Contoh';
  if (field.type === 'date') return new Date().toISOString().split('T')[0];
  if (field.type === 'number') return '1';
  return `Contoh ${field.label}`;
}

const SuratTemplatePage: React.FC = () => {
  const { profile } = useProfile();
  const [templates, setTemplates] = useState<SuratTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<'list' | 'builder'>('list');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<SuratTemplate>>(EMPTY_FORM);
  const [fullscreenPreview, setFullscreenPreview] = useState(false);

  const canManage = ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'].includes(profile.role);
  const canDelete = ['admin', 'petugas', 'staff', 'bendahara', 'sekertaris'].includes(profile.role);

  const { isAdminPasswordModalOpen, confirmAdmin, onConfirm, onClose } = useAdminConfirm();

  const fetchData = async () => {
    setLoading(true);
    try {
      const data = await sheetService.getSuratTemplates();
      setTemplates(data.sort((a, b) => (a.urutan || 0) - (b.urutan || 0)));
    } catch (error) {
      console.error('Error fetching surat templates:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openNewTemplate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setMode('builder');
  };

  const openEditTemplate = (template: SuratTemplate) => {
    setEditingId(template.id);
    setForm(template);
    setMode('builder');
  };

  const backToList = () => {
    setMode('list');
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const handleDelete = (id: string) => {
    confirmAdmin(async () => {
      try {
        await sheetService.deleteSuratTemplate(id);
        fetchData();
      } catch (error) {
        console.error('Error deleting surat template:', error);
      }
    });
  };

  const handleToggleActive = async (template: SuratTemplate) => {
    try {
      await sheetService.updateSuratTemplate({ ...template, isActive: !template.isActive });
      fetchData();
    } catch (error) {
      console.error('Error toggling surat template status:', error);
    }
  };

  const fields: SuratTemplateField[] = form.fields || [];

  const updateField = (index: number, patch: Partial<SuratTemplateField>) => {
    const next = fields.map((f, i) => (i === index ? { ...f, ...patch } : f));
    setForm({ ...form, fields: next });
  };

  const addField = () => {
    const existingKeys = fields.map((f) => f.key);
    const label = `Field Baru ${fields.length + 1}`;
    const newField: SuratTemplateField = {
      key: slugifyKey(label, existingKeys),
      label,
      type: 'text',
      required: false,
    };
    setForm({ ...form, fields: [...fields, newField] });
  };

  const removeField = (index: number) => {
    setForm({ ...form, fields: fields.filter((_, i) => i !== index) });
  };

  const handleFieldLabelChange = (index: number, label: string) => {
    const existingKeys = fields.filter((_, i) => i !== index).map((f) => f.key);
    updateField(index, { label, key: slugifyKey(label, existingKeys) });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nama?.trim()) return;

    const data: SuratTemplate = {
      id: editingId || Date.now().toString(),
      nama: form.nama.trim(),
      fields,
      bodyTemplate: form.bodyTemplate || '',
      isActive: form.isActive !== false,
      urutan: form.urutan ?? templates.length + 1,
    };

    try {
      if (editingId) {
        await sheetService.updateSuratTemplate(data);
      } else {
        await sheetService.addSuratTemplate(data);
      }
      await fetchData();
      backToList();
    } catch (error) {
      console.error('Error saving surat template:', error);
    }
  };

  const previewFieldData: Record<string, string> = {};
  fields.forEach((f) => { previewFieldData[f.key] = sampleValueFor(f); });

  const previewTemplate: SuratTemplate = {
    id: editingId || 'preview',
    nama: form.nama || 'Template Baru',
    fields,
    bodyTemplate: form.bodyTemplate || '<p class="text-slate-400 italic">Isi surat akan muncul di sini saat Anda mulai mengetik...</p>',
    isActive: true,
  };

  const activeCount = templates.filter((t) => t.isActive).length;

  const renderPreview = () => (
    <LetterPreview
      letter={{ type: form.nama || 'Template Baru', notes: 'Contoh keperluan surat' }}
      manualData={SAMPLE_MANUAL_DATA}
      template={previewTemplate}
      fieldData={previewFieldData}
    />
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (mode === 'builder') {
    return (
      <div className="space-y-6 animate-fadeIn">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <button onClick={backToList} className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-slate-600 mb-1.5 transition-colors">
              <ArrowLeft className="w-3.5 h-3.5" />
              Kembali ke daftar template
            </button>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              {editingId ? `Edit: ${form.nama || 'Template'}` : 'Template Surat Baru'}
            </h1>
            <p className="text-slate-500 text-sm">Perubahan langsung terlihat di pratinjau sebelah kanan.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
          {/* Builder form */}
          <div className="lg:col-span-3 space-y-5">
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5" /> Nama Jenis Surat
              </label>
              <input
                type="text"
                value={form.nama || ''}
                onChange={(e) => setForm({ ...form, nama: e.target.value })}
                placeholder="Contoh: Surat Keterangan Usaha"
                className="w-full text-lg font-bold p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 outline-none"
              />
            </div>

            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5">
                  <ListChecks className="w-3.5 h-3.5" /> Field Kustom (opsional)
                </label>
                <button type="button" onClick={addField} className="text-[11px] font-bold text-white bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1.5 rounded-lg flex items-center gap-1 transition-colors">
                  <Plus className="w-3 h-3" /> Tambah Field
                </button>
              </div>
              <p className="text-[11px] text-slate-400">Data tambahan khusus jenis surat ini, di luar data pemohon standar (nama, NIK, alamat, dll).</p>

              {fields.length === 0 && (
                <div className="text-center py-6 border-2 border-dashed border-slate-100 rounded-xl text-xs text-slate-400">
                  Belum ada field kustom. Surat ini hanya memakai data pemohon standar.
                </div>
              )}

              <div className="space-y-2">
                {fields.map((field, index) => (
                  <div key={index} className="p-3 border border-slate-200 rounded-xl space-y-2 bg-slate-50/50">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={field.label}
                        onChange={(e) => handleFieldLabelChange(index, e.target.value)}
                        placeholder="Label field"
                        className="flex-1 text-xs p-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500/20 bg-white"
                      />
                      <select
                        value={field.type}
                        onChange={(e) => updateField(index, { type: e.target.value as SuratTemplateField['type'] })}
                        className="text-xs p-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500/20 bg-white"
                      >
                        {FIELD_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{FIELD_TYPE_LABELS[t]}</option>)}
                      </select>
                      <button type="button" onClick={() => removeField(index)} className="p-1.5 text-slate-400 hover:text-rose-600">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {field.type === 'select' && (
                      <input
                        type="text"
                        value={(field.options || []).join(', ')}
                        onChange={(e) => updateField(index, { options: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })}
                        placeholder="Pilihan, dipisah koma"
                        className="w-full text-xs p-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500/20 bg-white"
                      />
                    )}
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">[{field.key}]</span>
                      <label className="flex items-center gap-1.5 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={field.required || false}
                          onChange={(e) => updateField(index, { required: e.target.checked })}
                          className="w-3.5 h-3.5 rounded border-slate-300 text-emerald-500 focus:ring-emerald-500/30"
                        />
                        <span className="text-[10px] font-semibold text-slate-500">Wajib diisi</span>
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5">
                <PenSquare className="w-3.5 h-3.5" /> Isi Surat
              </label>
              <RichTextEditor
                value={form.bodyTemplate || ''}
                onChange={(html) => setForm({ ...form, bodyTemplate: html })}
                tokens={[...COMMON_TOKENS, ...fields.map((f) => ({ key: f.key, label: f.label }))]}
              />
            </div>

            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={form.isActive !== false}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  className="w-4 h-4 rounded border-slate-300 text-emerald-500 focus:ring-emerald-500/30"
                />
                <span className="text-sm font-semibold text-slate-700">Aktifkan template ini</span>
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={backToList}
                  className="px-4 py-2.5 border border-slate-200 text-slate-600 font-bold rounded-xl text-sm hover:bg-slate-50 transition-all"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={!form.nama?.trim()}
                  className="px-6 py-2.5 bg-emerald-600 text-white font-bold rounded-xl text-sm shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {editingId ? 'Simpan Perubahan' : 'Simpan Template'}
                </button>
              </div>
            </div>
          </div>

          {/* Live preview */}
          <div className="lg:col-span-2 lg:sticky lg:top-6">
            <div className="bg-slate-900 rounded-2xl shadow-2xl overflow-hidden border border-slate-800">
              <div className="flex items-center justify-between px-4 py-3 bg-slate-800/60">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-400"></span>
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
                  <span className="ml-2 text-[11px] font-bold text-slate-300 flex items-center gap-1.5">
                    <Sparkles className="w-3 h-3 text-emerald-400" /> Pratinjau Langsung
                  </span>
                </div>
                <button
                  onClick={() => setFullscreenPreview(true)}
                  title="Perbesar"
                  className="p-1.5 text-slate-400 hover:text-white transition-colors"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="bg-slate-100 p-4 max-h-[75vh] overflow-y-auto flex justify-center">
                <div style={{ zoom: 0.5 } as React.CSSProperties}>
                  {renderPreview()}
                </div>
              </div>
            </div>
            <p className="text-[11px] text-slate-400 mt-2 flex items-center gap-1.5 px-1">
              <Info className="w-3 h-3" /> Data pada pratinjau adalah contoh — data asli terisi otomatis saat surat dibuat.
            </p>
          </div>
        </div>

        {fullscreenPreview && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={() => setFullscreenPreview(false)}>
            <div className="bg-slate-100 rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto p-6" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-900">Pratinjau: {form.nama || 'Template Baru'}</h3>
                <button onClick={() => setFullscreenPreview(false)} className="p-1.5 text-slate-400 hover:text-slate-700">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex justify-center overflow-x-auto">
                {renderPreview()}
              </div>
            </div>
          </div>
        )}

        <AdminPasswordModal isOpen={isAdminPasswordModalOpen} onClose={onClose} onConfirm={onConfirm} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link to="/app/surat" className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-slate-600 mb-1.5 transition-colors">
            <ArrowLeft className="w-3.5 h-3.5" />
            Kembali ke Kelola Surat
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">Template Surat</h1>
          <p className="text-slate-500 text-sm">{templates.length} template · {activeCount} aktif</p>
        </div>
        {canManage && (
          <button
            onClick={openNewTemplate}
            className="flex items-center gap-2 px-5 py-3 bg-emerald-600 text-white rounded-xl text-sm font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-600/20"
          >
            <Plus className="w-4 h-4" />
            Template Baru
          </button>
        )}
      </div>

      {templates.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-12 text-center">
          <FileText className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 text-sm mb-4">Belum ada template surat.</p>
          {canManage && (
            <button onClick={openNewTemplate} className="px-5 py-2.5 bg-emerald-600 text-white rounded-xl text-sm font-bold hover:bg-emerald-700 transition-all">
              Buat Template Pertama
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {templates.map((template) => (
            <div key={template.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 hover:shadow-md transition-shadow group">
              <div className="flex items-start justify-between mb-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${template.isActive ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
                  <FileText className="w-5 h-5" />
                </div>
                {canManage && (
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => openEditTemplate(template)} className="p-1.5 text-slate-400 hover:text-emerald-600 transition-colors">
                      <Pencil className="w-4 h-4" />
                    </button>
                    {canDelete && (
                      <button onClick={() => handleDelete(template.id)} className="p-1.5 text-slate-400 hover:text-rose-600 transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                )}
              </div>
              <h3 className="font-bold text-slate-900 text-sm mb-1">{template.nama}</h3>
              <p className="text-xs text-slate-400 mb-4">
                {template.fields.length > 0 ? `${template.fields.length} field kustom` : 'Data standar saja'}
              </p>
              <button
                onClick={() => canManage && handleToggleActive(template)}
                disabled={!canManage}
                className={`inline-flex items-center gap-1.5 text-[10px] font-bold px-2 py-1 rounded uppercase transition-colors ${
                  template.isActive ? 'text-emerald-600 bg-emerald-50 hover:bg-emerald-100' : 'text-slate-400 bg-slate-100 hover:bg-slate-200'
                } ${!canManage ? 'cursor-default opacity-70' : ''}`}
              >
                {template.isActive ? <ToggleRight className="w-3.5 h-3.5" /> : <ToggleLeft className="w-3.5 h-3.5" />}
                {template.isActive ? 'Aktif' : 'Nonaktif'}
              </button>
            </div>
          ))}
        </div>
      )}

      {canManage && (
        <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl p-6 text-white shadow-xl text-sm leading-relaxed">
          <h3 className="text-sm font-bold mb-2 flex items-center gap-2"><Sparkles className="w-4 h-4 text-emerald-400" /> Cara kerja Template Surat</h3>
          <ul className="text-slate-300 text-xs space-y-1.5 list-disc list-inside">
            <li>Setiap jenis surat punya <b>isi surat</b> sendiri yang bisa diedit bebas seperti Word, lengkap dengan pratinjau langsung.</li>
            <li>Klik tombol <b>variabel</b> di editor untuk menyisipkan data pemohon (nama, NIK, alamat, dll) yang otomatis terisi saat surat dibuat.</li>
            <li><b>Field Kustom</b> dipakai untuk data tambahan yang hanya dibutuhkan jenis surat tertentu, misalnya tanggal meninggal untuk Surat Keterangan Kematian.</li>
            <li>Template nonaktif tidak akan muncul sebagai pilihan saat membuat surat baru.</li>
          </ul>
        </div>
      )}

      <AdminPasswordModal isOpen={isAdminPasswordModalOpen} onClose={onClose} onConfirm={onConfirm} />
    </div>
  );
};

export default SuratTemplatePage;
