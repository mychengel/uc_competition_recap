import { AnimatePresence, motion } from 'framer-motion';

export default function DeleteConfirmModal({ open, reportTitle, submitting, error, onCancel, onConfirm }) {
  if (!open) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/50 px-4 backdrop-blur-sm"
        onClick={onCancel}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          transition={{ duration: 0.2 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-sm rounded-2xl bg-[var(--surface-card)] p-6 shadow-2xl"
        >
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--status-critical)]/10 text-[var(--status-critical)]">
            <svg viewBox="0 0 20 20" fill="none" className="h-5 w-5">
              <path d="M4 6h12M8.5 6V4.5a1 1 0 0 1 1-1h1a1 1 0 0 1 1 1V6M6 6v9a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M8.5 9v5M11.5 9v5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </div>
          <h3 className="text-lg font-bold text-[var(--text-primary)]">Hapus Report?</h3>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Report <span className="font-semibold text-[var(--text-primary)]">"{reportTitle}"</span> beserta seluruh
            file .xlsx-nya akan dihapus permanen. Tindakan ini tidak bisa dibatalkan.
          </p>
          {error && <p className="mt-2 text-xs font-medium text-[var(--status-critical)]">{error}</p>}
          <div className="mt-5 flex gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 rounded-xl border border-[var(--gridline)] px-4 py-2.5 text-sm font-semibold text-[var(--text-secondary)] transition-colors hover:bg-ink-100"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={submitting}
              className="flex-1 rounded-xl bg-[var(--status-critical)] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? 'Menghapus…' : 'Hapus'}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
