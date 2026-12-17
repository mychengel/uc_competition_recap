import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { fetchReportDashboard, extractErrorMessage } from '../api/client.js';
import { SCOPE_DEFS } from '../lib/scopes.js';
import DashboardBody from '../components/Dashboard/DashboardBody.jsx';

function formatDate(iso) {
  try {
    return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export default function DashboardPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [payload, setPayload] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setPayload(null);
    setError('');
    fetchReportDashboard(id)
      .then(setPayload)
      .catch((err) => setError(extractErrorMessage(err)));
  }, [id]);

  if (error) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-6 py-20 text-center">
        <p className="text-lg font-bold text-[var(--text-primary)]">Gagal memuat dashboard</p>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">{error}</p>
        <button
          onClick={() => navigate('/history')}
          className="mt-6 rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-600"
        >
          Kembali ke Histori
        </button>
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

  const { report } = payload;

  return (
    <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-[var(--accent-text)]">
            {SCOPE_DEFS[report.scopeType]?.label ?? report.scopeType}
          </p>
          <h1 className="mt-0.5 text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">{report.title}</h1>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Dibuat {formatDate(report.createdAt)} &middot; {report.files.map((f) => f.academicYearLabel).join(', ')}
          </p>
        </div>
        <button
          onClick={() => navigate('/history')}
          className="rounded-xl border border-[var(--gridline)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:bg-ink-100"
        >
          Lihat Histori Lain
        </button>
      </motion.div>

      <DashboardBody rows={payload.rows} />
    </div>
  );
}
