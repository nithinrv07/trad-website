import { AnimatePresence, motion } from 'framer-motion';
import { useUI } from '../../store/ui';
import { Icon } from './Icon';

export function Toasts() {
  const toasts = useUI((s) => s.toasts);
  const dismiss = useUI((s) => s.dismissToast);
  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-[60] flex flex-col items-center gap-2 px-4" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div key={t.id} layout initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            className={`teak-glass pointer-events-auto flex max-w-md items-center gap-3 rounded-[4px] px-4 py-3 text-[14px] text-ivory ${t.tone === 'error' ? 'border-maroon-2' : ''}`}
            role={t.tone === 'error' ? 'alert' : 'status'}>
            <span className={t.tone === 'error' ? 'text-[#ff9a8a]' : 'text-gold-2'}><Icon name={t.tone === 'error' ? 'close' : 'check'} size={18} /></span>
            <span className="flex-1">{t.message}</span>
            {t.action && (
              <button className="font-label text-[11px] uppercase tracking-[0.2em] text-gold-2 hover:text-gold" onClick={() => { t.action!.run(); dismiss(t.id); }}>
                {t.action.label}
              </button>
            )}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
