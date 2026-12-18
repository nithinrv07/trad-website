import { AnimatePresence, motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../../store/cart';
import { useQuote } from '../../hooks/useQuote';
import { useUI } from '../../store/ui';
import { Icon } from '../UI/Icon';
import { CartLines, CartSummary } from './CartContents';

export function CartDrawer() {
  const open = useUI((s) => s.cartOpen);
  const close = () => useUI.getState().setCartOpen(false);
  const lines = useCart((s) => s.lines);
  const { error } = useQuote(lines);
  const navigate = useNavigate();
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 bg-teak/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={(e) => e.target === e.currentTarget && close()}>
          <motion.aside
            className="paper absolute inset-y-0 right-0 flex w-full max-w-md flex-col shadow-2xl"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-modal="true"
            aria-label="Your cart"
          >
            <header className="flex items-center justify-between px-6 py-5 text-ivory" style={{ background: 'repeating-linear-gradient(90deg, rgba(0,0,0,0.1) 0 2px, transparent 2px 9px), linear-gradient(180deg, #4a2c1a, #2a1710)' }}>
              <div>
                <p className="eyebrow text-gold-2">Your selection</p>
                <h2 className="font-display text-[28px] font-semibold leading-tight">Cart</h2>
              </div>
              <button onClick={close} autoFocus className="rounded-full p-2 text-ivory/80 hover:bg-white/10 hover:text-ivory" aria-label="Close cart"><Icon name="close" /></button>
            </header>
            <div className="h-[3px] bg-gradient-to-r from-gold-3 via-gold-2 to-gold-3" />
            {lines.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
                <p className="font-display text-[24px]">Your cart is empty</p>
                <p className="text-[14px] text-muted">Walk through the rooms and choose a photograph to take home.</p>
                <button className="btn-ghost mt-2" onClick={() => { close(); navigate('/gallery'); }}>Browse the collection</button>
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto px-6"><CartLines /></div>
                <div className="border-t border-sand px-6 py-5">
                  <CartSummary />
                  <button className="btn-maroon mt-4 w-full" disabled={Boolean(error)} onClick={() => { close(); navigate('/checkout'); }}>
                    Checkout <Icon name="arrow" size={16} />
                  </button>
                </div>
              </>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
