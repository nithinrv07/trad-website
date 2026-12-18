import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useCatalog } from './store/catalog';
import { useUI } from './store/ui';
import { startAuth } from './store/auth';
import { useWishlist } from './store/wishlist';
import { LoadingScreen } from './components/UI/LoadingScreen';
import { Toasts } from './components/UI/Toasts';
import { Loading } from './components/UI/PageShell';
import { ExperienceHud } from './components/Navigation/ExperienceHud';
import { FloatingNav } from './components/Navigation/FloatingNav';
import { RoomDirectory } from './components/Navigation/RoomDirectory';
import { PhotoDetailModal } from './components/Product/PhotoDetail';
import { CartDrawer } from './components/Cart/CartDrawer';
import { AuthModal } from './components/Authentication/AuthModal';
import { hasWebGL, initialQuality, type Quality } from './utils/webgl';
import { audio } from './systems/AudioManager/audio';
import GalleryPage from './pages/GalleryPage';
import PhotoPage from './pages/PhotoPage';
import WishlistPage from './pages/WishlistPage';
import CheckoutPage from './pages/CheckoutPage';
import OrderPage from './pages/OrderPage';
import AccountPage from './pages/AccountPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import NotFound from './pages/NotFound';

const Experience = lazy(() => import('./scenes/Experience'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));

function useGlobalKeys() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && useUI.getState().closeTop()) e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

/** The 3D mansion: mounted on first visit to "/" and kept alive (paused) while other pages are open. */
function World({ onHome }: { onHome: boolean }) {
  const { catalog, status, error, load } = useCatalog();
  const entered = useUI((s) => s.entered);
  const overlay = useUI((s) => !!(s.openPhotoId || s.cartOpen || s.authOpen || s.directoryOpen));
  const [webgl] = useState(hasWebGL);
  const [quality, setQuality] = useState<Quality>(() => (new URLSearchParams(location.search).get('q') as Quality) || initialQuality());
  const [ready, setReady] = useState(false);
  const visited = useRef(false);
  const navigate = useNavigate();
  if (onHome) visited.current = true;

  const progress = status === 'ready' ? (ready ? 1 : 0.62) : status === 'error' ? 0 : 0.25;
  return (
    <>
      {webgl && catalog && visited.current && (
        <Suspense fallback={null}>
          <Experience catalog={catalog} active={onHome} controlsEnabled={onHome && entered && !overlay} quality={quality} onQualityDrop={() => setQuality('low')} onReady={() => setReady(true)} />
        </Suspense>
      )}
      {onHome && entered && <ExperienceHud />}
      <AnimatePresence>
        {onHome && !entered && (
          <LoadingScreen
            progress={progress}
            ready={ready}
            status={status === 'ready' ? 'Raising the street' : 'Gathering the collection'}
            webgl={webgl}
            error={error}
            onRetry={load}
            onEnter={() => {
              if (!webgl) return navigate('/gallery');
              audio.unlock();
              audio.setEnabled(useUI.getState().soundOn);
              useUI.setState({ entered: true });
            }}
          />
        )}
      </AnimatePresence>
    </>
  );
}

export default function App() {
  const { pathname } = useLocation();
  const load = useCatalog((s) => s.load);
  const onHome = pathname === '/';
  const isAdmin = pathname.startsWith('/admin');
  const reduceMotion = useReducedMotion();
  useGlobalKeys();

  useEffect(() => {
    void load();
    startAuth((user) => void useWishlist.getState().syncWithAccount(user.id));
  }, [load]);

  // Pause sound while reading pages; resume it when returning to the mansion.
  useEffect(() => {
    const { entered, soundOn } = useUI.getState();
    if (!onHome) audio.setEnabled(false);
    else if (entered) audio.setEnabled(soundOn);
  }, [onHome]);

  // Scroll each new page to the top.
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scroller.current?.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <World onHome={onHome} />
      {!onHome && (
        <div ref={scroller} className="fixed inset-0 z-[5] overflow-y-auto overscroll-contain bg-ivory">
          <Suspense fallback={<div className="p-20"><Loading /></div>}>
            <motion.div key={pathname} className="min-h-full" initial={{ opacity: 0, y: reduceMotion ? 0 : 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduceMotion ? 0.15 : 0.4, ease: [0.22, 1, 0.36, 1] }}>
            <Routes>
              <Route path="/gallery" element={<GalleryPage />} />
              <Route path="/gallery/:category" element={<GalleryPage />} />
              <Route path="/photo/:slug" element={<PhotoPage />} />
              <Route path="/wishlist" element={<WishlistPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/orders/:id" element={<OrderPage />} />
              <Route path="/account" element={<AccountPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
            </motion.div>
          </Suspense>
        </div>
      )}
      {!isAdmin && <FloatingNav />}
      <PhotoDetailModal />
      <CartDrawer />
      <AuthModal />
      <RoomDirectory />
      <Toasts />
    </>
  );
}
