import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  fetchReportHistory,
  verifyAuthCode,
  setReportIncluded,
  deleteReport,
  extractErrorMessage,
} from '../api/client.js';
import { SCOPE_DEFS } from '../lib/scopes.js';
import AuthCodeModal from '../components/AuthCodeModal.jsx';
import DeleteConfirmModal from '../components/History/DeleteConfirmModal.jsx';

function formatDate(iso) {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export default function HistoryPage() {
  const navigate = useNavigate();
  const [reports, setReports] = useState(null);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');

  const [isAdmin, setIsAdmin] = useState(false);
  const [adminCode, setAdminCode] = useState('');
  const [authOpen, setAuthOpen] = useState(false);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');

  const [togglingIds, setTogglingIds] = useState(() => new Set());
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    fetchReportHistory()
      .then(setReports)
      .catch((err) => setError(extractErrorMessage(err)));
  }, []);

  async function handleAuthSubmit(code) {
    setAuthSubmitting(true);
    setAuthError('');
    try {
      await verifyAuthCode(code);
      setIsAdmin(true);
      setAdminCode(code);
      setAuthOpen(false);
    } catch (err) {
      setAuthError(extractErrorMessage(err));
    } finally {
      setAuthSubmitting(false);
    }
  }

  function exitAdminMode() {
    setIsAdmin(false);
    setAdminCode('');
  }

  async function handleToggleIncluded(report) {
    const nextValue = !report.includeInDashboard;
    setActionError('');
    setTogglingIds((prev) => new Set(prev).add(report.id));
    setReports((prev) => prev.map((r) => (r.id === report.id ? { ...r, includeInDashboard: nextValue } : r)));
    try {
      await setReportIncluded(report.id, nextValue, adminCode);
    } catch (err) {
      setActionError(extractErrorMessage(err));
      setReports((prev) =>
        prev.map((r) => (r.id === report.id ? { ...r, includeInDashboard: !nextValue } : r))
      );
    } finally {
      setTogglingIds((prev) => {
        const next = new Set(prev);
        next.delete(report.id);
        return next;
      });
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleteSubmitting(true);
    setDeleteError('');
    try {
      await deleteReport(deleteTarget.id, adminCode);
      setReports((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      setDeleteError(extractErrorMessage(err));
    } finally {
      setDeleteSubmitting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">Histori Report</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Klik salah satu report untuk membuka kembali dashboard-nya.
          </p>
        </div>

        {isAdmin ? (
          <div className="flex items-center gap-2 rounded-xl border border-[var(--status-good)]/30 bg-[var(--status-good)]/10 px-3 py-2">
            <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--status-good)]" />
            <span className="text-xs font-bold text-[var(--status-good)]">Mode Admin aktif</span>
            <button
              type="button"
              onClick={exitAdminMode}
              className="ml-1 text-xs font-semibold text-[var(--text-muted)] underline hover:text-[var(--text-primary)]"
            >
              Keluar
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setAuthError('');
              setAuthOpen(true);
            }}
            className="flex items-center gap-1.5 rounded-xl border border-[var(--gridline)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:bg-ink-100"
          >
            <svg viewBox="0 0 20 20" fill="none" className="h-3.5 w-3.5">
              <path d="M10 2 4 5v5c0 4 2.5 6.7 6 8 3.5-1.3 6-4 6-8V5l-6-3Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
            </svg>
            Mode Admin
          </button>
        )}
      </div>

      {isAdmin && (
        <p className="mt-3 text-xs text-[var(--text-muted)]">
          Centang report untuk ditampilkan di menu <span className="font-semibold">Dashboard Report</span>, atau
          hapus report yang sudah tidak diperlukan.
        </p>
      )}

      {error && (
        <div className="mt-6 rounded-xl bg-[var(--status-critical)]/10 px-4 py-3 text-sm font-medium text-[var(--status-critical)]">
          {error}
        </div>
      )}
      {actionError && (
        <div className="mt-6 flex items-center justify-between gap-3 rounded-xl bg-[var(--status-critical)]/10 px-4 py-3 text-sm font-medium text-[var(--status-critical)]">
          {actionError}
          <button type="button" onClick={() => setActionError('')} className="shrink-0 font-bold">
            &times;
          </button>
        </div>
      )}

      {!reports && !error && (
        <div className="mt-8 flex flex-col gap-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-2xl bg-ink-100" />
          ))}
        </div>
      )}

      {reports && reports.length === 0 && (
        <div className="mt-10 flex flex-col items-center rounded-2xl border border-dashed border-[var(--gridline)] bg-[var(--surface-card)] py-16 text-center">
          <p className="text-sm font-semibold text-[var(--text-primary)]">Belum ada report tersimpan</p>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">Buat report pertama Anda melalui menu "Tambah Report Baru".</p>
          <button
            onClick={() => navigate('/new')}
            className="mt-5 rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-600"
          >
            Tambah Report Baru
          </button>
        </div>
      )}

      <div className="mt-6 flex flex-col gap-3">
        {reports?.map((r, i) => {
          const toggling = togglingIds.has(r.id);
          return (
            <motion.div
              key={r.id}
              role="button"
              tabIndex={0}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: i * 0.04 }}
              onClick={() => navigate(`/dashboard/${r.id}`)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') navigate(`/dashboard/${r.id}`);
              }}
              className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-5 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-lg hover:shadow-brand-500/10"
            >
              <div className="flex min-w-0 items-center gap-4">
                {isAdmin && (
                  <input
                    type="checkbox"
                    checked={r.includeInDashboard}
                    disabled={toggling}
                    onClick={(e) => e.stopPropagation()}
                    onChange={() => handleToggleIncluded(r)}
                    title="Tampilkan di Dashboard Report"
                    className="h-5 w-5 shrink-0 cursor-pointer accent-[var(--color-brand-500)] disabled:cursor-not-allowed disabled:opacity-50"
                  />
                )}
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft-bg)] text-[var(--accent-text)]">
                  <svg viewBox="0 0 20 20" fill="none" className="h-5 w-5">
                    <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h9A1.5 1.5 0 0 1 16 5.5v9a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 4 14.5v-9Z" stroke="currentColor" strokeWidth="1.5" />
                    <path d="M7 8h6M7 11h6M7 14h3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-base font-bold text-[var(--text-primary)]">{r.title}</p>
                    {!isAdmin && r.includeInDashboard && (
                      <span className="rounded-full bg-[var(--status-good)]/10 px-2 py-0.5 text-[10px] font-bold text-[var(--status-good)]">
                        Di Dashboard Report
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                    {SCOPE_DEFS[r.scopeType]?.label ?? r.scopeType} &middot; dibuat {formatDate(r.createdAt)}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {r.files.map((f) => (
                      <span key={f.label} className="rounded-full bg-ink-100 px-2 py-0.5 text-[11px] font-semibold text-ink-700">
                        {f.label} &middot; {f.academicYearLabel} &middot; {f.rowCount} baris
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteError('');
                      setDeleteTarget(r);
                    }}
                    title="Hapus report"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--status-critical)]/10 hover:text-[var(--status-critical)]"
                  >
                    <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4">
                      <path d="M4 6h12M8.5 6V4.5a1 1 0 0 1 1-1h1a1 1 0 0 1 1 1V6M6 6v9a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                )}
                <svg viewBox="0 0 20 20" fill="none" className="h-5 w-5 text-ink-400">
                  <path d="M7.5 5 13 10l-5.5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </motion.div>
          );
        })}
      </div>

      <AuthCodeModal
        open={authOpen}
        submitting={authSubmitting}
        error={authError}
        onCancel={() => !authSubmitting && setAuthOpen(false)}
        onSubmit={handleAuthSubmit}
        description="Masukkan kode akses admin untuk mengelola Histori Report."
        submitLabel="Masuk"
        submittingLabel="Memeriksa…"
      />

      <DeleteConfirmModal
        open={Boolean(deleteTarget)}
        reportTitle={deleteTarget?.title}
        submitting={deleteSubmitting}
        error={deleteError}
        onCancel={() => !deleteSubmitting && setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
