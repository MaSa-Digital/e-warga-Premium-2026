import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PublicNav } from '../../components/PublicNav';
import { platformService } from '../../services/platformService';

const PaymentPage: React.FC = () => {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    if (!orderId) return;
    try {
      const result = await platformService.getPayment(orderId);
      setData(result);
      if (result.order?.status === 'paid') {
        setTimeout(() => navigate('/login'), 1200);
      }
    } catch (err: any) {
      setError(err.message);
    }
  };

  useEffect(() => {
    load();
    const timer = setInterval(load, 4000);
    return () => clearInterval(timer);
  }, [orderId]);

  const simulate = async () => {
    if (!orderId) return;
    setBusy(true);
    try {
      await platformService.simulatePayment(orderId);
      await load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const order = data?.order;
  const paid = order?.status === 'paid';

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <PublicNav />
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="rounded-[32px] border border-white/10 bg-white/5 p-8">
          <p className="text-amber-400 text-xs font-black uppercase tracking-widest">Pembayaran</p>
          <h1 className="text-3xl font-black mt-2">{paid ? 'Pembayaran berhasil' : 'Selesaikan pembayaran'}</h1>
          {error && <p className="mt-4 text-rose-300 text-sm">{error}</p>}

          {order && (
            <div className="mt-8 space-y-4">
              <Row label="Komunitas" value={data.tenant?.name} />
              <Row label="Kode" value={data.tenant?.slug} />
              <Row label="Paket" value={data.plan?.name} />
              <Row label="Nominal" value={`Rp ${Number(order.amount).toLocaleString('id-ID')}`} />
              <Row label="Gateway" value={`${data.gateway?.provider} ${data.gateway?.isSandbox ? '· sandbox' : ''}`} />
              <Row label="Status" value={order.status} />
            </div>
          )}

          {!paid && (
            <div className="mt-8 space-y-3">
              {order?.paymentUrl && (
                <a href={order.paymentUrl} target="_blank" rel="noreferrer" className="block text-center py-4 rounded-2xl bg-amber-500 text-slate-900 font-black">
                  Bayar sekarang
                </a>
              )}
              {data?.gateway?.isSandbox && (
                <button onClick={simulate} disabled={busy} className="w-full py-4 rounded-2xl bg-white/10 font-bold hover:bg-white/15 disabled:opacity-60">
                  {busy ? 'Memproses...' : 'Simulasi bayar (sandbox)'}
                </button>
              )}
              <p className="text-xs text-slate-500 text-center">Halaman ini refresh otomatis. Isi kredensial gateway di tabel system_config untuk mode live.</p>
            </div>
          )}

          {paid && (
            <Link to="/login" className="mt-8 block text-center py-4 rounded-2xl bg-emerald-500 text-slate-950 font-black">
              Masuk ke dashboard
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};

const Row: React.FC<{ label: string; value?: string }> = ({ label, value }) => (
  <div className="flex justify-between gap-4 text-sm border-b border-white/5 pb-3">
    <span className="text-slate-400">{label}</span>
    <span className="font-bold">{value || '-'}</span>
  </div>
);

export default PaymentPage;
