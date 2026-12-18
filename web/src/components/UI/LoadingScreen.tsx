import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Doorway } from './Doorway';
import { isTouchDevice } from '../../utils/webgl';

interface Props {
  progress: number;
  ready: boolean;
  status: string;
  webgl: boolean;
  error: string | null;
  onEnter: () => void;
  onRetry: () => void;
}

/** Branded opening screen: doorway illustration, kolam progress line, gold type. */
export function LoadingScreen({ progress, ready, status, webgl, error, onEnter, onRetry }: Props) {
  return (
    <motion.div
      className="fixed inset-0 z-40 flex items-center justify-center overflow-hidden bg-teak text-gold-2"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 1.1, ease: [0.22, 1, 0.36, 1] } }}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{ backgroundImage: 'radial-gradient(circle, #e3c77d 1.2px, transparent 1.6px)', backgroundSize: '26px 26px' }}
      />
      <div className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(ellipse at 50% 40%, rgba(110,29,29,0.55), transparent 65%)' }} />
      <div className="relative flex w-full max-w-xl flex-col items-center px-6 text-center">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}>
          <Doorway progress={progress} className="h-44 w-36 text-gold sm:h-56 sm:w-44" />
        </motion.div>
        <motion.h1
          className="mt-6 font-display text-[44px] font-semibold leading-none tracking-[0.32em] text-gold-2 sm:text-[64px]"
          initial={{ opacity: 0, letterSpacing: '0.5em' }}
          animate={{ opacity: 1, letterSpacing: '0.32em' }}
          transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1] }}
        >
          KARAIKUDI
        </motion.h1>
        <p className="mt-2 font-tamil text-[15px] text-gold/80">காரைக்குடி</p>
        <p className="mt-4 max-w-sm font-display text-[19px] italic text-ivory/80 sm:text-[21px]">An Immersive Tamil Heritage Photography Gallery</p>
        <div className="kolam-rule mt-8 w-40" />

        <div className="mt-8 flex min-h-[112px] flex-col items-center gap-4">
          {!webgl ? (
            <>
              <p className="max-w-sm text-[14px] text-ivory/75">This device can’t display the 3D mansion, but the whole collection is open in the gallery.</p>
              <Link to="/gallery" className="btn-gold">Open the gallery</Link>
            </>
          ) : error ? (
            <>
              <p className="max-w-sm text-[14px] text-ivory/80">{error}</p>
              <button className="btn-gold" onClick={onRetry}>Try again</button>
            </>
          ) : ready ? (
            <motion.div className="flex flex-col items-center gap-4" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              <button className="btn-gold px-8 py-3.5 text-[13px]" onClick={onEnter} autoFocus>
                Step onto the street
              </button>
              <Link to="/gallery" className="eyebrow text-gold/70 underline-offset-4 transition hover:text-gold-2 hover:underline">
                or browse the 2D gallery
              </Link>
            </motion.div>
          ) : (
            <div className="flex flex-col items-center gap-3" role="status" aria-live="polite">
              <div className="h-px w-56 overflow-hidden bg-gold/20">
                <div className="h-full bg-gold transition-[width] duration-500" style={{ width: `${Math.round(progress * 100)}%` }} />
              </div>
              <p className="eyebrow text-gold/70">{status}</p>
            </div>
          )}
        </div>
        <p className="mt-6 text-[12px] text-ivory/40">{isTouchDevice() ? 'Best with sound · joystick to walk · drag to look' : 'Best with sound · WASD or arrow keys to walk · drag to look'}</p>
      </div>
    </motion.div>
  );
}
