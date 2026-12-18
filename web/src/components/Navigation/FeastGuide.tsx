import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FEAST, nearTable } from '../../scenes/DiningHall/menu';
import { player } from '../../systems/PlayerMovement/player';
import { useUI } from '../../store/ui';
import { Icon } from '../UI/Icon';

/** A card naming the dishes on the table, shown while the visitor stands beside it. */
export function FeastGuide({ compact }: { compact: boolean }) {
  const inDining = useUI((s) => s.zone === 'dining');
  const [near, setNear] = useState(false);
  const [open, setOpen] = useState(!compact);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!inDining) {
      setNear(false);
      setDismissed(false);
      return;
    }
    const id = window.setInterval(() => setNear(nearTable(player.x, player.z)), 300);
    return () => clearInterval(id);
  }, [inDining]);

  return (
    <AnimatePresence>
      {near && !dismissed && (
        <motion.section
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className={`teak-glass pointer-events-auto absolute w-[min(420px,calc(100vw-2rem))] rounded-[4px] p-5 text-ivory ${compact ? 'right-4 top-[150px]' : 'bottom-6 right-6'}`}
          aria-label="Dishes on the table"
        >
          <button className="absolute right-3 top-3 rounded-full p-1 text-ivory/60 hover:text-ivory" onClick={() => setDismissed(true)} aria-label="Close the feast guide">
            <Icon name="close" size={16} />
          </button>
          <p className="font-tamil text-[13px] text-gold-2">விருந்து</p>
          <h2 className="font-display text-[24px] font-semibold leading-tight">A Chettinad feast</h2>
          <p className="mt-1 text-[13px] text-ivory/70">Served on banana leaf, lunch on one side of the table and tiffin on the other.</p>
          {compact && (
            <button className="mt-3 text-[13px] text-gold-2 underline-offset-4 hover:underline" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
              {open ? 'Hide the dishes' : 'See what’s served'}
            </button>
          )}
          {open && (
            <ul className="mt-3 max-h-[38vh] space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin]">
              {FEAST.map((d) => (
                <li key={d.name} className="border-t border-gold/15 pt-2 text-[13px] leading-snug">
                  <span className="font-medium text-ivory">{d.name}</span>
                  <span className="ml-2 font-tamil text-[12px] text-gold-2">{d.tamil}</span>
                  <span className="block text-ivory/65">{d.note}</span>
                </li>
              ))}
            </ul>
          )}
        </motion.section>
      )}
    </AnimatePresence>
  );
}
