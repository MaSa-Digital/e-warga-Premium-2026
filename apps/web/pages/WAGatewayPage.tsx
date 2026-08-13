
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
  RefreshCw,
  History,
  Bell,
  Search,
  RotateCcw
} from 'lucide-react';
import { sheetService } from '../services/sheetService';
import { waService } from '../services/waService';
import { Resident, WAGatewayConfig, WAMessageTemplate, WAMessageLog, DueRecord } from '../types';
import { useProfile } from '../context/ProfileContext';

const WAGatewayPage: React.FC = () => {
  const { profile } = useProfile();
  const [activeTab, setActiveTab] = useState<'broadcast' | 'manual' | 'reminders' | 'history' | 'templates' | 'integration'>('broadcast');
  const [config, setConfig] = useState<WAGatewayConfig | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<{ success: boolean; message: string; device?: any } | null>(null);
  const [isCheckingConnection, setIsCheckingConnection] = useState(false);
  const [templates, setTemplates] = useState<WAMessageTemplate[]>([]);
  const [residents, setResidents] = useState<Resident[]>([]);
  const [waLogs, setWaLogs] = useState<WAMessageLog[]>([]);
  const [dues, setDues] = useState<DueRecord[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Broadcast State
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [customMessage, setCustomMessage] = useState<string>('');
  const [filterGang, setFilterGang] = useState<string>('Semua');
  const [isSending, setIsSending] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [broadcastLogs, setBroadcastLogs] = useState<string[]>([]);
  const [testNumber, setTestNumber] = useState('');

  // Manual Send State
  const [manualRecipient, setManualRecipient] = useState('');
  const [manualRecipientName, setManualRecipientName] = useState('');
  const [manualMessage, setManualMessage] = useState('');
  const [isManualSending, setIsManualSending] = useState(false);

  // Reminders State
  const [reminderMonth, setReminderMonth] = useState(new Date().getMonth() + 1);
  const [reminderYear, setReminderYear] = useState(new Date().getFullYear());
  const [reminderType, setReminderType] = useState<'Bulanan' | 'Gang' | 'Sampah'>('Bulanan');
  const [dueDate, setDueDate] = useState('10'); // Default due date is 10th
  const [isSendingAllReminders, setIsSendingAllReminders] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [cfg, tmpls, res, logs, dueRecs] = await Promise.all([
        sheetService.getWAConfig(),
        sheetService.getWATemplates(),
        sheetService.getResidents(),
        sheetService.getWALogs(),
        sheetService.getDues()
      ]);
      setConfig(cfg);
      setTemplates(tmpls);
      setResidents(res);
      setWaLogs(logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()));
      setDues(dueRecs);
      if (cfg.dueDate) setDueDate(cfg.dueDate);
      if (tmpls.length > 0) setSelectedTemplateId(tmpls[0].id);
      
      // Initial connection check
      if (cfg.apiKey) {
        checkConnection(cfg.apiKey, cfg.provider);
      }
    } catch (error) {
      console.error('Error fetching WA data:', error);
    } finally {
      setLoading(false);
    }
  };

  const checkConnection = async (apiKey: string, provider: string) => {
    setIsCheckingConnection(true);
    const result = await waService.checkConnection(apiKey, provider);
    setConnectionStatus(result);
    setIsCheckingConnection(false);
    
    // Update config status in sheet service if changed
    if (config && config.status !== (result.success ? 'Connected' : 'Disconnected')) {
      const newConfig = { ...config, status: result.success ? 'Connected' : 'Disconnected' as any };
      setConfig(newConfig);
      sheetService.saveWAConfig(newConfig);
    }
  };

  const handleSaveConfig = async () => {
    if (!config) return;
    await sheetService.saveWAConfig(config);
    await checkConnection(config.apiKey, config.provider);
    alert('Konfigurasi berhasil disimpan');
  };

  const handleSaveTemplates = async (newTemplates: WAMessageTemplate[]) => {
    await sheetService.saveWATemplates(newTemplates);
    setTemplates(newTemplates);
  };

  const handleManualSend = async () => {
    if (!config?.apiKey) {
      alert('API Key belum diatur');
      return;
    }
    if (!manualRecipient || !manualMessage) {
      alert('Nomor tujuan dan pesan tidak boleh kosong');
      return;
    }

    setIsManualSending(true);
    const normalized = waService.normalizePhoneNumber(manualRecipient);
    const success = await waService.sendMessage(
      config.apiKey, 
      normalized, 
      manualMessage, 
      config.provider,
      manualRecipientName || 'Manual Recipient',
      'Manual'
    );
    
    setIsManualSending(false);
    if (success) {
      alert('Pesan berhasil dikirim!');
      setManualRecipient('');
      setManualRecipientName('');
      setManualMessage('');
      fetchData(); // Refresh history
    } else {
      alert('Gagal mengirim pesan. Periksa API Key dan koneksi.');
    }
  };

  const handleResend = async (log: WAMessageLog) => {
    if (!config?.apiKey) {
      alert('API Key belum diatur');
      return;
    }
    
    if (!confirm(`Kirim ulang pesan ke ${log.recipientName}?`)) return;

    const success = await waService.sendMessage(
      config.apiKey,
      log.recipientNumber,
      log.message,
      config.provider,
      log.recipientName,
      log.type
    );

    if (success) {
      alert('Pesan berhasil dikirim ulang!');
      fetchData();
    } else {
      alert('Gagal mengirim ulang pesan.');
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
    setBroadcastLogs([]);
    setProgress({ current: 0, total: targetResidents.length });

    await waService.sendBroadcast(targetResidents, message, {
      apiKey: config.apiKey,
      provider: config.provider,
      delayMs: 10000,
      onLog: (msg) => setBroadcastLogs(prev => [msg, ...prev].slice(0, 50)),
      onProgress: (current, total) => setProgress({ current, total }),
      onComplete: (results) => {
        setIsSending(false);
        alert(`Broadcast selesai!\nBerhasil: ${results.success}\nGagal: ${results.failed}`);
        fetchData();
      }
    });
  };

  const handleSendReminder = async (resident: Resident) => {
    if (!config?.apiKey) {
      alert('API Key belum diatur');
      return;
    }

    const template = templates.find(t => t.category === 'Tagihan');
    let message = template?.content || 'Halo [NAMA], ini adalah pengingat iuran [JENIS] untuk bulan [BULAN] [TAHUN]. Mohon segera melakukan pembayaran. Terima kasih.';
    
    const monthNames = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
    
    message = message
      .replace(/\[NAMA\]/g, resident.kepalaKeluarga)
      .replace(/\[BLOK\]/g, resident.blok)
      .replace(/\[NOMOR\]/g, resident.noRumah)
      .replace(/\[JENIS\]/g, reminderType)
      .replace(/\[BULAN\]/g, monthNames[reminderMonth - 1])
      .replace(/\[TAHUN\]/g, reminderYear.toString())
      .replace(/\[TGL_JATUH_TEMPO\]/g, dueDate);

    const phone = waService.normalizePhoneNumber(resident.noWhatsapp);
    if (!phone) {
      alert('Nomor WhatsApp tidak valid');
      return;
    }

    const success = await waService.sendMessage(
      config.apiKey,
      phone,
      message,
      config.provider,
      resident.kepalaKeluarga,
      'Reminder'
    );

    if (success) {
      alert('Pengingat berhasil dikirim!');
      fetchData();
    } else {
      alert('Gagal mengirim pengingat.');
    }
  };

  const handleSendAllReminders = async () => {
    if (!config?.apiKey) {
      alert('API Key belum diatur');
      return;
    }

    const unpaid = getUnpaidResidents();
    if (unpaid.length === 0) {
      alert('Tidak ada warga yang belum lunas');
      return;
    }

    if (!confirm(`Kirim pengingat ke ${unpaid.length} warga yang belum lunas?`)) return;

    const template = templates.find(t => t.category === 'Tagihan');
    let messageTemplate = template?.content || 'Halo [NAMA], ini adalah pengingat iuran [JENIS] untuk bulan [BULAN] [TAHUN]. Jatuh tempo tanggal [TGL_JATUH_TEMPO]. Mohon segera melakukan pembayaran. Terima kasih.';
    
    const monthNames = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
    
    // Pre-process template with common variables
    const baseMessage = messageTemplate
      .replace(/\[JENIS\]/g, reminderType)
      .replace(/\[BULAN\]/g, monthNames[reminderMonth - 1])
      .replace(/\[TAHUN\]/g, reminderYear.toString())
      .replace(/\[TGL_JATUH_TEMPO\]/g, dueDate);

    setIsSendingAllReminders(true);
    setBroadcastLogs([]);
    setProgress({ current: 0, total: unpaid.length });

    await waService.sendBroadcast(unpaid, baseMessage, {
      apiKey: config.apiKey,
      provider: config.provider,
      delayMs: 10000,
      type: 'Reminder',
      onLog: (msg) => setBroadcastLogs(prev => [msg, ...prev].slice(0, 50)),
      onProgress: (current, total) => setProgress({ current, total }),
      onComplete: (results) => {
        setIsSendingAllReminders(false);
        alert(`Pengiriman pengingat selesai!\nBerhasil: ${results.success}\nGagal: ${results.failed}`);
        fetchData();
      }
    });
  };

  const getUnpaidResidents = () => {
    return residents.filter(r => {
      if (r.status !== 'Aktif') return false;
      const paid = dues.some(d => 
        d.residentId === r.id && 
        d.month === reminderMonth && 
        d.year === reminderYear && 
        d.type === reminderType && 
        d.status === 'Lunas'
      );
      return !paid;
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
        <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 shadow-sm overflow-x-auto no-scrollbar">
          <button 
            onClick={() => setActiveTab('broadcast')}
            className={`px-3 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${activeTab === 'broadcast' ? 'bg-slate-900 text-white shadow-md' : 'text-slate-600 hover:bg-slate-50'}`}
          >
            <Send className="w-3 h-3 inline-block mr-1.5" />
            Broadcast
          </button>
          <button 
            onClick={() => setActiveTab('manual')}
            className={`px-3 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${activeTab === 'manual' ? 'bg-slate-900 text-white shadow-md' : 'text-slate-600 hover:bg-slate-50'}`}
          >
            <Phone className="w-3 h-3 inline-block mr-1.5" />
            Manual
          </button>
          <button 
            onClick={() => setActiveTab('reminders')}
            className={`px-3 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${activeTab === 'reminders' ? 'bg-slate-900 text-white shadow-md' : 'text-slate-600 hover:bg-slate-50'}`}
          >
            <Bell className="w-3 h-3 inline-block mr-1.5" />
            Tagihan
          </button>
          <button 
            onClick={() => setActiveTab('history')}
            className={`px-3 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${activeTab === 'history' ? 'bg-slate-900 text-white shadow-md' : 'text-slate-600 hover:bg-slate-50'}`}
          >
            <History className="w-3 h-3 inline-block mr-1.5" />
            Riwayat
          </button>
          <button 
            onClick={() => setActiveTab('templates')}
            className={`px-3 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${activeTab === 'templates' ? 'bg-slate-900 text-white shadow-md' : 'text-slate-600 hover:bg-slate-50'}`}
          >
            <FileText className="w-3 h-3 inline-block mr-1.5" />
            Template
          </button>
          <button 
            onClick={() => setActiveTab('integration')}
            className={`px-3 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${activeTab === 'integration' ? 'bg-slate-900 text-white shadow-md' : 'text-slate-600 hover:bg-slate-50'}`}
          >
            <Settings className="w-3 h-3 inline-block mr-1.5" />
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
              <div className="flex items-center justify-between">
                <label className="block text-sm font-medium text-slate-700">Status Koneksi</label>
                {isCheckingConnection ? (
                  <div className="flex items-center gap-1 text-xs text-slate-400">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    Mengecek...
                  </div>
                ) : connectionStatus ? (
                  <div className={`flex items-center gap-1 text-xs font-bold uppercase ${connectionStatus.success ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {connectionStatus.success ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                    {connectionStatus.success ? 'Terhubung' : 'Terputus'}
                  </div>
                ) : (
                  <div className="text-xs text-slate-400 italic">Belum dicek</div>
                )}
              </div>

              {connectionStatus && !connectionStatus.success && (
                <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl text-[10px] text-rose-600 font-medium">
                  {connectionStatus.message}
                </div>
              )}

              {connectionStatus?.device && (
                <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl space-y-1">
                  <div className="flex justify-between text-[10px]">
                    <span className="text-slate-400">Device:</span>
                    <span className="font-bold text-slate-700">{connectionStatus.device.name || connectionStatus.device.device_status || '-'}</span>
                  </div>
                  <div className="flex justify-between text-[10px]">
                    <span className="text-slate-400">Nomor:</span>
                    <span className="font-bold text-slate-700">{connectionStatus.device.number || connectionStatus.device.sender || '-'}</span>
                  </div>
                </div>
              )}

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
                onClick={() => {
                  if (!testNumber) return alert('Masukkan nomor tujuan');
                  waService.sendMessage(config.apiKey, waService.normalizePhoneNumber(testNumber), 'Tes koneksi WA Gateway', config.provider);
                  alert('Pesan tes dikirim. Cek riwayat untuk status.');
                  fetchData();
                }}
                className="w-full py-3 bg-emerald-50 text-emerald-700 font-bold rounded-xl hover:bg-emerald-100 transition-all flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                Kirim Pesan Tes
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'manual' && (
        <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200 p-8 shadow-sm space-y-6">
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Phone className="w-6 h-6 text-indigo-600" />
            Kirim Pesan Manual
          </h2>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Nama Penerima (Opsional)</label>
                <input 
                  type="text"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={manualRecipientName}
                  onChange={(e) => setManualRecipientName(e.target.value)}
                  placeholder="Contoh: Pak Budi"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Nomor WhatsApp</label>
                <input 
                  type="text"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={manualRecipient}
                  onChange={(e) => setManualRecipient(e.target.value)}
                  placeholder="Contoh: 08123456789"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Isi Pesan</label>
              <textarea 
                className="w-full h-40 px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
                value={manualMessage}
                onChange={(e) => setManualMessage(e.target.value)}
                placeholder="Tulis pesan Anda di sini..."
              />
            </div>
            <button 
              onClick={handleManualSend}
              disabled={isManualSending}
              className={`w-full py-4 rounded-xl font-bold text-white shadow-lg transition-all flex items-center justify-center gap-3 ${
                isManualSending ? 'bg-slate-400 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200'
              }`}
            >
              {isManualSending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
              Kirim Pesan Sekarang
            </button>
          </div>
        </div>
      )}

      {activeTab === 'reminders' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Bell className="w-5 h-5 text-amber-600" />
                  Pengingat Tagihan Warga
                </h2>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2">
                    <label className="text-xs font-bold text-slate-400 uppercase">Jatuh Tempo:</label>
                    <input 
                      type="number"
                      min="1"
                      max="31"
                      className="w-16 px-2 py-2 rounded-lg border border-slate-200 text-sm font-bold outline-none"
                      value={dueDate}
                      onChange={(e) => {
                        setDueDate(e.target.value);
                        if (config) {
                          const newConfig = { ...config, dueDate: e.target.value };
                          setConfig(newConfig);
                          sheetService.saveWAConfig(newConfig);
                        }
                      }}
                    />
                  </div>
                  <select 
                    className="px-3 py-2 rounded-lg border border-slate-200 text-sm font-bold outline-none"
                    value={reminderType}
                    onChange={(e) => setReminderType(e.target.value as any)}
                  >
                    <option value="Bulanan">Iuran Bulanan</option>
                    <option value="Gang">Iuran Gang</option>
                    <option value="Sampah">Iuran Sampah</option>
                  </select>
                  <select 
                    className="px-3 py-2 rounded-lg border border-slate-200 text-sm font-bold outline-none"
                    value={reminderMonth}
                    onChange={(e) => setReminderMonth(Number(e.target.value))}
                  >
                    {Array.from({length: 12}, (_, i) => (
                      <option key={i+1} value={i+1}>{new Date(0, i).toLocaleString('id-ID', {month: 'long'})}</option>
                    ))}
                  </select>
                  <select 
                    className="px-3 py-2 rounded-lg border border-slate-200 text-sm font-bold outline-none"
                    value={reminderYear}
                    onChange={(e) => setReminderYear(Number(e.target.value))}
                  >
                    {[2023, 2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
                  </select>
                  <button 
                    onClick={handleSendAllReminders}
                    disabled={isSendingAllReminders || isSending}
                    className={`px-4 py-2 rounded-lg text-sm font-bold text-white shadow-md transition-all flex items-center gap-2 ${
                      isSendingAllReminders || isSending ? 'bg-slate-400 cursor-not-allowed' : 'bg-amber-600 hover:bg-amber-700'
                    }`}
                  >
                    {isSendingAllReminders ? <Loader2 className="w-4 h-4 animate-spin" /> : <Bell className="w-4 h-4" />}
                    Kirim Semua
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-slate-100">
                      <th className="px-4 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider">Warga</th>
                      <th className="px-4 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider">Alamat</th>
                      <th className="px-4 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider">Status</th>
                      <th className="px-4 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {getUnpaidResidents().length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-4 py-8 text-center text-slate-400 italic">Semua warga sudah lunas untuk periode ini.</td>
                      </tr>
                    ) : (
                      getUnpaidResidents().map(r => (
                        <tr key={r.id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-4 py-4">
                            <div className="text-sm font-bold text-slate-900">{r.kepalaKeluarga}</div>
                            <div className="text-xs text-slate-500">{r.noWhatsapp}</div>
                          </td>
                          <td className="px-4 py-4 text-sm text-slate-600">
                            Blok {r.blok} No {r.noRumah}
                          </td>
                          <td className="px-4 py-4">
                            <span className="px-2 py-1 rounded-full bg-rose-50 text-rose-600 text-[10px] font-bold uppercase border border-rose-100">Belum Lunas</span>
                          </td>
                          <td className="px-4 py-4 text-right">
                            <button 
                              onClick={() => handleSendReminder(r)}
                              className="p-2 bg-amber-50 text-amber-600 rounded-lg hover:bg-amber-100 transition-colors"
                              title="Kirim Pengingat"
                            >
                              <Send className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {(isSending || isSendingAllReminders) && (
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
                {broadcastLogs.length === 0 ? (
                  <p className="text-xs text-slate-400 italic text-center py-8">Belum ada aktivitas pengiriman.</p>
                ) : (
                  broadcastLogs.map((log, i) => (
                    <div key={i} className="text-[10px] font-mono p-2 bg-slate-50 rounded border border-slate-100 text-slate-600 break-words">
                      {log}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'history' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex justify-between items-center">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <History className="w-5 h-5 text-slate-600" />
              Riwayat Pesan Terkirim
            </h2>
            <button 
              onClick={fetchData}
              className="p-2 text-slate-400 hover:text-slate-900 transition-colors"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  <th className="px-6 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider">Waktu</th>
                  <th className="px-6 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider">Penerima</th>
                  <th className="px-6 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider">Pesan</th>
                  <th className="px-6 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider">Tipe</th>
                  <th className="px-6 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {waLogs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-slate-400 italic">Belum ada riwayat pesan.</td>
                  </tr>
                ) : (
                  waLogs.map(log => (
                    <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4 text-xs text-slate-500 whitespace-nowrap">
                        {new Date(log.timestamp).toLocaleString('id-ID')}
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm font-bold text-slate-900">{log.recipientName}</div>
                        <div className="text-xs text-slate-500">{log.recipientNumber}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-xs text-slate-600 max-w-xs truncate" title={log.message}>
                          {log.message}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-[10px] font-bold text-slate-500 uppercase">{log.type}</span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-1">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            log.status === 'Sent' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-rose-50 text-rose-600 border border-rose-100'
                          }`}>
                            {log.status === 'Sent' ? <CheckCircle2 className="w-3 h-3 mr-1" /> : <AlertCircle className="w-3 h-3 mr-1" />}
                            {log.status === 'Sent' ? 'Terkirim' : 'Gagal'}
                          </span>
                          {log.error && <span className="text-[9px] text-rose-400 italic truncate max-w-[100px]">{log.error}</span>}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        {log.status === 'Failed' && (
                          <button 
                            onClick={() => handleResend(log)}
                            className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                            title="Kirim Ulang"
                          >
                            <RotateCcw className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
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
                    {['[NAMA]', '[BLOK]', '[NOMOR]', '[JENIS]', '[BULAN]', '[TAHUN]', '[TGL_JATUH_TEMPO]'].map(v => (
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

            {(isSending || isSendingAllReminders) && (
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
                {broadcastLogs.length === 0 ? (
                  <p className="text-xs text-slate-400 italic text-center py-8">Belum ada aktivitas broadcast.</p>
                ) : (
                  broadcastLogs.map((log, i) => (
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
