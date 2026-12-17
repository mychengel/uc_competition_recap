import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { fetchDashboardReport, extractErrorMessage } from '../api/client.js';
import DashboardBody from '../components/Dashboard/DashboardBody.jsx';

export default function DashboardReportPage() {
  const navigate = useNavigate();
  const [payload, setPayload] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboardReport()
      .then(setPayload)
      .catch((err) => setError(extractErrorMessage(err)));
  }, []);

  if (error) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-6 py-20 text-center">
        <p className="text-lg font-bold text-[var(--text-primary)]">Gagal memuat Dashboard Report</p>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">{error}</p>
      </div>
    );
  }

  if (!payload) {
    return (
      <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6">
        <div className="h-9 w-1/3 animate-pulse rounded-lg bg-ink-100" />
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-ink-100" />
          ))}
        </div>
      </div>
    );
  }

  if (payload.reports.length === 0) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-6 py-20 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--accent-soft-bg)] text-[var(--accent-text)]">
          <svg viewBox="0 0 24 24" fill="none" className="h-8 w-8">
            <path d="M4 19V6a1 1 0 0 1 1-1h9l6 6v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M8 13h8M8 16.5h5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </span>
        <h1 className="mt-5 text-xl font-bold text-[var(--text-primary)]">Belum ada report yang ditampilkan</h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          Dashboard Report menggabungkan data dari report yang dicentang di menu Histori Report. Minta admin untuk
          mencentang report yang ingin ditampilkan di sini lewat Mode Admin (kode akses diperlukan).
        </p>
        <button
          onClick={() => navigate('/history')}
          className="mt-6 rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-600"
        >
          Buka Histori Report
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
        <p className="text-xs font-bold uppercase tracking-wide text-[var(--accent-text)]">
          Gabungan {payload.reports.length} report
        </p>
        <h1 className="mt-0.5 text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">Dashboard Report</h1>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {payload.reports.map((r) => (
            <span key={r.id} className="rounded-full bg-ink-100 px-2.5 py-1 text-[11px] font-semibold text-ink-700">
              {r.title}
            </span>
          ))}
        </div>
      </motion.div>

      <DashboardBody rows={payload.rows} />
    </div>
  );
}
