import { useLocation, useNavigate } from 'react-router-dom';
import { useUI } from '../../store/ui';
import { cartCount, useCart } from '../../store/cart';
import { useWishlist } from '../../store/wishlist';
import { audio } from '../../systems/AudioManager/audio';
import { SPAWN } from '../../scenes/shared/layout';
import { Icon } from '../UI/Icon';

function NavButton({ icon, label, onClick, badge, active }: { icon: string; label: string; onClick: () => void; badge?: number; active?: boolean }) {
  return (
    <button onClick={onClick} aria-label={label} title={label}
      className={`group relative flex h-10 w-10 items-center justify-center rounded-full transition sm:h-11 sm:w-11 ${active ? 'bg-gold/20 text-gold-2' : 'text-ivory/85 hover:bg-white/10 hover:text-gold-2'}`}>
      <Icon name={icon} size={19} />
      {badge ? <span className="absolute -right-0.5 -top-0.5 min-w-[18px] rounded-full bg-gold px-1 text-[10px] font-medium leading-[18px] text-teak">{badge}</span> : null}
      <span className="pointer-events-none absolute top-full mt-2 hidden whitespace-nowrap rounded-[3px] bg-teak px-2 py-1 text-[11px] text-ivory opacity-0 shadow-lg transition group-hover:opacity-100 sm:block">{label}</span>
    </button>
  );
}

/** Minimal floating navigation that stays out of the way of the 3D view. */
export function FloatingNav() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const lines = useCart((s) => s.lines);
  const wishCount = useWishlist((s) => s.ids.length);
  const soundOn = useUI((s) => s.soundOn);
  const entered = useUI((s) => s.entered);
  const inWorld = pathname === '/';

  return (
    <nav aria-label="Main" className="teak-glass fixed right-3 top-3 z-30 flex items-center gap-0.5 rounded-full p-1 sm:right-5 sm:top-4">
      <NavButton icon="home" label="Home" active={inWorld} onClick={() => {
        if (inWorld && entered) useUI.getState().requestTeleport(SPAWN.x, SPAWN.z, SPAWN.yaw);
        navigate('/');
      }} />
      <NavButton icon="map" label="Explore rooms" onClick={() => useUI.getState().setDirectoryOpen(true)} />
      <NavButton icon="gallery" label="Gallery" active={pathname.startsWith('/gallery')} onClick={() => navigate('/gallery')} />
      <NavButton icon="heart" label="Wishlist" badge={wishCount} active={pathname === '/wishlist'} onClick={() => navigate('/wishlist')} />
      <NavButton icon="bag" label="Cart" badge={cartCount(lines)} onClick={() => useUI.getState().setCartOpen(true)} />
      <NavButton icon="user" label="Account" active={pathname.startsWith('/account')} onClick={() => navigate('/account')} />
      <NavButton icon={soundOn ? 'soundOn' : 'soundOff'} label={soundOn ? 'Sound on' : 'Sound off'} onClick={() => {
        const on = !soundOn;
        audio.unlock();
        audio.setEnabled(on);
        useUI.setState({ soundOn: on });
      }} />
      {inWorld && entered && (
        <NavButton icon="exit" label="Exit exhibition" onClick={() => {
          useUI.setState({ entered: false, focusedPhotoId: null, focusedFrameKey: null });
          audio.setEnabled(false);
        }} />
      )}
    </nav>
  );
}
