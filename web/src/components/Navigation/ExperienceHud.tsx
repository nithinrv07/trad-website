import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { fromPricePaise, formatINR } from '@shared/pricing';
import { categoryBySlug } from '@shared/categories';
import { useUI } from '../../store/ui';
import { findPhoto, useCatalog } from '../../store/catalog';
import { zoneLabel } from '../../scenes/shared/layout';
import { input } from '../../systems/input';
import { player } from '../../systems/PlayerMovement/player';
import { audio } from '../../systems/AudioManager/audio';
import { isTouchDevice } from '../../utils/webgl';
import { TouchControls } from './TouchControls';
import { FeastGuide } from './FeastGuide';

const fade = { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: 6 }, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] as const } };

/** Minimal overlay on the 3D world: location, walking hint, entrance welcome and photo info. */
export function ExperienceHud() {
  const zone = useUI((s) => s.zone);
  const doorState = useUI((s) => s.doorState);
  const focusedId = useUI((s) => s.focusedPhotoId);
  const hintDismissed = useUI((s) => s.hintDismissed);
  const catalog = useCatalog((s) => s.catalog);
  const photo = focusedId ? findPhoto(catalog, focusedId) : undefined;
  const touch = isTouchDevice();
  const label = zoneLabel(zone);
  const [showHint, setShowHint] = useState(!hintDismissed);

  // Hide the walking hint once the visitor has walked a few metres.
  useEffect(() => {
    if (!showHint) return;
    const start = { x: player.x, z: player.z };
    const id = setInterval(() => {
      if (Math.hypot(player.x - start.x, player.z - start.z) > 4) {
        setShowHint(false);
        useUI.setState({ hintDismissed: true });
      }
    }, 400);
    return () => clearInterval(id);
  }, [showHint]);

  const atEntrance = (zone === 'entrance' || zone === 'verandah') && doorState === 'closed';
  const enter = () => {
    audio.unlock();
    useUI.setState({ doorState: 'opening' });
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-10 select-none">
      <div className="teak-glass absolute left-4 top-[72px] rounded-[4px] px-4 py-2.5 sm:left-6 sm:top-5">
        <p className="font-display text-[20px] font-semibold leading-none tracking-[0.3em] text-gold-2">KARAIKUDI</p>
        <AnimatePresence mode="wait">
          <motion.p key={zone} {...fade} className="mt-1.5 text-[12.5px] text-ivory/90">
            {label.room && <span className="mb-0.5 block font-label text-[10px] uppercase tracking-[0.22em] text-gold-2/90">{label.room}</span>}
            {label.title}
            {label.tamil && <span className="ml-2 font-tamil text-[12px] text-gold-2">{label.tamil}</span>}
          </motion.p>
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {showHint && !atEntrance && (
          <motion.div {...fade} className={`teak-glass absolute left-1/2 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-full px-5 py-2.5 text-center text-[13px] text-ivory/90 ${touch ? 'bottom-[calc(env(safe-area-inset-bottom)+176px)]' : 'bottom-8'}`}>
            {touch ? 'Use the joystick to walk · drag to look around' : (
              <>Use <kbd className="font-label text-gold-2">W A S D</kbd> to explore · drag to look · <kbd className="font-label text-gold-2">Shift</kbd> to stroll faster</>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {atEntrance && (
          <motion.div {...fade} className={`absolute inset-x-0 flex justify-center px-4 ${touch ? 'bottom-[calc(env(safe-area-inset-bottom)+176px)]' : 'bottom-10'}`}>
            <div className="teak-glass pointer-events-auto flex max-w-md flex-col items-center rounded-[4px] px-8 py-6 text-center">
              <p className="font-tamil text-[14px] text-gold-2">வணக்கம்</p>
              <p className="mt-1 font-display text-[26px] font-semibold leading-tight text-ivory">Welcome to Our Heritage Gallery</p>
              <p className="mt-2 text-[13px] text-ivory/70">Eight rooms of Tamil photography await inside the mansion.</p>
              <button className="btn-gold mt-5" onClick={enter}>
                Enter the house {!touch && <span className="opacity-60">· E</span>}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {photo && catalog && (
          <motion.div key={photo.id} {...fade} className={`absolute inset-x-0 flex justify-center px-4 ${touch ? 'bottom-[calc(env(safe-area-inset-bottom)+176px)]' : 'bottom-6'}`}>
            <div className="paper gilt-rule pointer-events-auto flex w-full max-w-lg items-center gap-4 rounded-[3px] p-4 pr-5 shadow-2xl">
              <img src={photo.thumb_url} alt="" className="h-20 w-20 shrink-0 object-cover shadow-md ring-4 ring-ivory" />
              <div className="min-w-0 flex-1">
                <p className="eyebrow text-muted">{categoryBySlug(photo.category)?.name}{photo.is_sample && <span className="ml-2 text-maroon">· Sample</span>}</p>
                <p className="truncate font-display text-[22px] font-semibold leading-tight">{photo.title}</p>
                <p className="truncate text-[13px] text-muted">{photo.photographer} · from {formatINR(fromPricePaise(photo, catalog.sizes))}</p>
                <p className="mt-1 line-clamp-1 text-[13px] text-ink/80">{photo.description}</p>
              </div>
              {!touch && (
                <button className="btn-maroon shrink-0 px-4" onClick={() => useUI.getState().openPhoto(photo.id)}>
                  View <span className="opacity-60">· E</span>
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <FeastGuide compact={touch} />

      {touch && (
        <div className="pointer-events-none">
          <TouchControls />
          {photo && (
            <button
              className="btn-gold pointer-events-auto fixed bottom-[calc(env(safe-area-inset-bottom)+56px)] right-6 z-20 h-16 w-16 rounded-full p-0"
              onClick={() => (input.interact = true)}
              aria-label="View photograph"
            >
              View
            </button>
          )}
        </div>
      )}
    </div>
  );
}
