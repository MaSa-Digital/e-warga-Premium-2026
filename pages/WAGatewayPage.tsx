
import React, { useState, useEffect } from 'react';
import { 
  MessageSquare, 
  Settings, 
  FileText, 
  Send, 
  CheckCircle2, 
  AlertCircle, 
  Loader2,
  Phone,
  Filter,
  Trash2,
  Plus,
  Save,
  RefreshCw
} from 'lucide-react';
import { sheetService } from '../services/sheetService';
import { waService } from '../services/waService';
import { Resident, WAGatewayConfig, WAMessageTemplate } from '../types';
import { useProfile } from '../context/ProfileContext';

const WAGatewayPage: React.FC = () => {
  const { profile } = useProfile();
  const [activeTab, setActiveTab] = useState<'broadcast' | 'templates' | 'integration'>('broadcast');
  const [config, setConfig] = useState<WAGatewayConfig | null>(null);
  const [templates, setTemplates] = useState<WAMessageTemplate[]>([]);
  const [residents, setResidents] = useState<Resident[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Broadcast State
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [customMessage, setCustomMessage] = useState<string>('');
  const [filterGang, setFilterGang] = useState<string>('Semua');
  const [isSending, setIsSending] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [logs, setLogs] = useState<string[]>([]);
  const [testNumber, setTestNumber] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [cfg, tmpls, res] = await Promise.all([
        sheetService.getWAConfig(),
        sheetService.getWATemplates(),
        sheetService.getResidents()
      ]);
      setConfig(cfg);
      setTemplates(tmpls);
      setResidents(res);
      if (tmpls.length > 0) setSelectedTemplateId(tmpls[0].id);
    } catch (error) {
      console.error('Error fetching WA data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveConfig = async () => {
    if (!config) return;
    await sheetService.saveWAConfig(config);
    alert('Konfigurasi berhasil disimpan');
  };

  const handleSaveTemplates = async (newTemplates: WAMessageTemplate[]) => {
    await sheetService.saveWATemplates(newTemplates);
    setTemplates(newTemplates);
  };

  const handleTestSend = async () => {
    if (!config?.apiKey) {
      alert('API Key belum diatur');
      return;
    }
    if (!testNumber) {
      alert('Masukkan nomor tujuan tes');
      return;
    }

    const normalized = waService.normalizePhoneNumber(testNumber);
    const success = await waService.sendMessage(config.apiKey, normalized, 'Ini adalah pesan tes dari E-Warga WA Gateway.', config.provider);
    
    if (success) {
      alert('Pesan tes berhasil dikirim!');
    } else {
      alert('Gagal mengirim pesan tes. Periksa API Key dan koneksi.');
    }
  };

  const handleStartBroadcast = async () => {
    if (!config?.apiKey) {
      alert('API Key belum diatur');
      return;
    }

    const template = templates.find(t => t.id === selectedTemplateId);
    const message = customMessage || template?.content || '';

    if (!message) {
      alert('Pesan tidak boleh kosong');
      return;
    }

    const targetResidents = residents.filter(r => 
      (filterGang === 'Semua' || r.gang === filterGang) && r.status === 'Aktif'
    );

    if (targetResidents.length === 0) {
      alert('Tidak ada warga yang sesuai kriteria filter');
      return;
    }

    if (!confirm(`Mulai kirim broadcast ke ${targetResidents.length} warga?`)) return;

    setIsSending(true);
    setLogs([]);
    setProgress({ current: 0, total: targetResidents.length });

    await waService.sendBroadcast(targetResidents, message, {
      apiKey: config.apiKey,
      provider: config.provider,
      delayMs: 10000, // 10 seconds delay as requested
      onLog: (msg) => setLogs(prev => [msg, ...prev].slice(0, 50)),
      onProgress: (current, total) => setProgress({ current, total }),
      onComplete: (results) => {
        setIsSending(false);
        alert(`Broadcast selesai!\nBerhasil: ${results.success}\nGagal: ${results.failed}`);
      }
    });
  };

  const gangs = Array.from(new Set(residents.map(r => r.gang).filter(Boolean))).sort();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-slate-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">WA Gateway</h1>
          <p className="text-slate-500">Integrasi dan Broadcast WhatsApp Warga</p>
        </div>
        <div className="flex items-center gap-2 bg-white p-1 rounded-xl border border-slate-200 shadow-sm">
          <button 
            onClick={() => setActiveTab('broadcast')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === 'broadcast' ? 'bg-slate-900 text-white shadow-md' : 'text-slate-600 hover:bg-slate-50'}`}
          >
            <Send className="w-4 h-4 inline-block mr-2" />
            Broadcast
          </button>
          <button 
            onClick={() => setActiveTab('templates')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === 'templates' ? 'bg-slate-900 text-white shadow-md' : 'text-slate-600 hover:bg-slate-50'}`}
          >
            <FileText className="w-4 h-4 inline-block mr-2" />
            Template
          </button>
          <button 
            onClick={() => setActiveTab('integration')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === 'integration' ? 'bg-slate-900 text-white shadow-md' : 'text-slate-600 hover:bg-slate-50'}`}
          >
            <Settings className="w-4 h-4 inline-block mr-2" />
            Integrasi
          </button>
        </div>
      </div>

      {activeTab === 'integration' && config && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Settings className="w-5 h-5 text-blue-600" />
              Pengaturan API
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Provider</label>
                <select 
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-slate-900 outline-none"
                  value={config.provider}
                  onChange={(e) => setConfig({...config, provider: e.target.value as any})}
                >
                  <option value="Fonnte">Fonnte</option>
                  <option value="Wablas">Wablas</option>
                  <option value="Custom">Custom API</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">API Key / Token</label>
                <input 
                  type="password"
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-slate-900 outline-none"
                  value={config.apiKey}
                  onChange={(e) => setConfig({...config, apiKey: e.target.value})}
                  placeholder="Masukkan API Key dari provider"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Nomor Pengirim</label>
                <input 
                  type="text"
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-slate-900 outline-none"
                  value={config.senderNumber}
                  onChange={(e) => setConfig({...config, senderNumber: e.target.value})}
                  placeholder="Contoh: 628123456789"
                />
              </div>
              <button 
                onClick={handleSaveConfig}
                className="w-full py-3 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-all flex items-center justify-center gap-2"
              >
                <Save className="w-4 h-4" />
                Simpan Konfigurasi
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <RefreshCw className="w-5 h-5 text-emerald-600" />
              Tes Koneksi
            </h2>
            <p className="text-sm text-slate-500">Kirim pesan tes untuk memastikan integrasi berjalan lancar.</p>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Nomor Tujuan Tes</label>
                <input 
                  type="text"
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-slate-900 outline-none"
                  value={testNumber}
                  onChange={(e) => setTestNumber(e.target.value)}
                  placeholder="Contoh: 08123456789"
                />
              </div>
              <button 
                onClick={handleTestSend}
                className="w-full py-3 bg-emerald-50 text-emerald-700 font-bold rounded-xl hover:bg-emerald-100 transition-all flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                Kirim Pesan Tes
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'templates' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-bold text-slate-900">Template Pesan</h2>
            <button 
              onClick={() => {
                const newTmpl: WAMessageTemplate = {
                  id: Date.now().toString(),
                  name: 'Template Baru',
                  category: 'Lainnya',
                  content: '',
                  variables: ['NAMA']
                };
                handleSaveTemplates([...templates, newTmpl]);
              }}
              className="px-4 py-2 bg-slate-900 text-white text-sm font-bold rounded-xl hover:bg-slate-800 transition-all flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Tambah Template
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {templates.map((tmpl, idx) => (
              <div key={tmpl.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4 relative group">
                <button 
                  onClick={() => handleSaveTemplates(templates.filter(t => t.id !== tmpl.id))}
                  className="absolute top-4 right-4 p-2 text-slate-400 hover:text-rose-600 transition-colors opacity-0 group-hover:opacity-100"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <div className="space-y-3">
                  <input 
                    className="text-lg font-bold text-slate-900 w-full border-none focus:ring-0 p-0"
                    value={tmpl.name}
                    onChange={(e) => {
                      const updated = [...templates];
                      updated[idx].name = e.target.value;
                      handleSaveTemplates(updated);
                    }}
                  />
                  <select 
                    className="text-xs font-medium px-2 py-1 rounded-full bg-slate-100 text-slate-600 border-none focus:ring-0"
                    value={tmpl.category}
                    onChange={(e) => {
                      const updated = [...templates];
                      updated[idx].category = e.target.value as any;
                      handleSaveTemplates(updated);
                    }}
                  >
                    <option value="Tagihan">Tagihan</option>
                    <option value="Informasi">Informasi</option>
                    <option value="Undangan">Undangan</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                  <textarea 
                    className="w-full h-32 px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-700 focus:ring-2 focus:ring-slate-900 outline-none resize-none"
                    value={tmpl.content}
                    onChange={(e) => {
                      const updated = [...templates];
                      updated[idx].content = e.target.value;
                      handleSaveTemplates(updated);
                    }}
                    placeholder="Tulis isi pesan template..."
                  />
                  <div className="flex flex-wrap gap-2">
                    {['[NAMA]', '[BLOK]', '[NOMOR]'].map(v => (
                      <button 
                        key={v}
                        onClick={() => {
                          const updated = [...templates];
                          updated[idx].content += v;
                          handleSaveTemplates(updated);
                        }}
                        className="text-[10px] font-mono bg-blue-50 text-blue-600 px-2 py-1 rounded border border-blue-100 hover:bg-blue-100"
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'broadcast' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Send className="w-5 h-5 text-indigo-600" />
                Kirim Broadcast
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Filter Gang</label>
                  <div className="relative">
                    <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <select 
                      className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-slate-900 outline-none appearance-none"
                      value={filterGang}
                      onChange={(e) => setFilterGang(e.target.value)}
                    >
                      <option value="Semua">Semua Gang</option>
                      {gangs.map(g => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Pilih Template</label>
                  <select 
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-slate-900 outline-none"
                    value={selectedTemplateId}
                    onChange={(e) => {
                      setSelectedTemplateId(e.target.value);
                      setCustomMessage('');
                    }}
                  >
                    {templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                    <option value="custom">Pesan Kustom</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Isi Pesan</label>
                <textarea 
                  className="w-full h-48 px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-700 focus:ring-2 focus:ring-slate-900 outline-none resize-none"
                  value={customMessage || templates.find(t => t.id === selectedTemplateId)?.content || ''}
                  onChange={(e) => setCustomMessage(e.target.value)}
                  placeholder="Isi pesan broadcast..."
                  disabled={selectedTemplateId !== 'custom'}
                />
                <p className="text-[10px] text-slate-400 mt-2 italic">
                  Gunakan variabel [NAMA], [BLOK], [NOMOR] untuk personalisasi otomatis.
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <button 
                  onClick={handleStartBroadcast}
                  disabled={isSending}
                  className={`w-full py-4 rounded-xl font-bold text-white shadow-lg transition-all flex items-center justify-center gap-3 ${
                    isSending ? 'bg-slate-400 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200'
                  }`}
                >
                  {isSending ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Mengirim Broadcast...
                    </>
                  ) : (
                    <>
                      <Send className="w-5 h-5" />
                      Mulai Kirim Broadcast
                    </>
                  )}
                </button>
              </div>
            </div>

            {isSending && (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-bold text-slate-900">Progres Pengiriman</span>
                  <span className="text-sm font-mono text-slate-500">{progress.current} / {progress.total}</span>
                </div>
                <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-indigo-600 transition-all duration-500"
                    style={{ width: `${(progress.current / progress.total) * 100}%` }}
                  />
                </div>
                <p className="text-xs text-slate-500 text-center italic">
                  Jangan menutup halaman ini hingga proses selesai untuk menghindari kegagalan pengiriman.
                </p>
              </div>
            )}
          </div>

          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Log Aktivitas</h3>
              <div className="h-[400px] overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                {logs.length === 0 ? (
                  <p className="text-xs text-slate-400 italic text-center py-8">Belum ada aktivitas broadcast.</p>
                ) : (
                  logs.map((log, i) => (
                    <div key={i} className="text-[10px] font-mono p-2 rounded bg-slate-50 border border-slate-100 text-slate-600 break-words">
                      {log}
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="bg-amber-50 rounded-2xl border border-amber-100 p-6 space-y-3">
              <div className="flex items-center gap-2 text-amber-800 font-bold text-sm">
                <AlertCircle className="w-4 h-4" />
                Tips Anti-Spam
              </div>
              <ul className="text-xs text-amber-700 space-y-2 list-disc pl-4">
                <li>Gunakan delay minimal 10 detik antar pesan.</li>
                <li>Gunakan variabel personalisasi agar pesan tidak identik.</li>
                <li>Pastikan nomor pengirim sudah sering digunakan untuk chat normal.</li>
                <li>Hindari mengirim ke nomor yang belum menyimpan nomor Anda.</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WAGatewayPage;
