import { AnimatePresence, motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { useCatalog } from '../../store/catalog';
import { useUI } from '../../store/ui';
import { ROOM_KIND, COURTYARD, CORRIDOR, COURTYARD_TELEPORT, DINING, DINING_TELEPORT, FEATURED_TELEPORT, HALL, HALL_TELEPORT, MANSION, ROOM_FAR, ROOM_NEAR, ROOMS, SPAWN, roomTeleport } from '../../scenes/shared/layout';
import { Icon } from '../UI/Icon';

/** Floor plan of the mansion; choosing a room walks the visitor straight to its door. */
export function RoomDirectory() {
  const open = useUI((s) => s.directoryOpen);
  const zone = useUI((s) => s.zone);
  const catalog = useCatalog((s) => s.catalog);
  const navigate = useNavigate();
  const close = () => useUI.getState().setDirectoryOpen(false);
  const go = (t: { x: number; z: number; yaw: number }) => {
    const ui = useUI.getState();
    if (t.x > MANSION.x0 && ui.doorState !== 'open') useUI.setState({ doorState: 'open' });
    ui.requestTeleport(t.x, t.z, t.yaw);
    useUI.setState({ entered: true, directoryOpen: false });
    navigate('/');
  };
  // Plan coordinates: x → horizontal (street on the left), z → vertical.
  const X0 = 2, X1 = 52, Z0 = -17, Z1 = 17;
  const sx = (x: number) => ((x - X0) / (X1 - X0)) * 600;
  const sz = (z: number) => ((z - Z0) / (Z1 - Z0)) * 520;
  const rect = (x0: number, z0: number, x1: number, z1: number) => ({ x: sx(x0), y: sz(Math.min(z0, z1)), width: sx(x1) - sx(x0), height: Math.abs(sz(z1) - sz(z0)) });
  const count = (slug: string) => catalog?.photos.filter((p) => p.category === slug).length ?? 0;

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-teak/70 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={(e) => e.target === e.currentTarget && close()}>
          <motion.div className="paper gilt-rule relative max-h-full w-full max-w-4xl overflow-y-auto rounded-[4px] p-6 shadow-2xl sm:p-8" initial={{ y: 16 }} animate={{ y: 0 }} exit={{ y: 10 }}
            role="dialog" aria-modal="true" aria-labelledby="dir-title">
            <button className="absolute right-4 top-4 rounded-full p-1.5 text-muted hover:text-ink" onClick={close} autoFocus aria-label="Close"><Icon name="close" size={18} /></button>
            <p className="eyebrow text-maroon">Explore the mansion</p>
            <h2 id="dir-title" className="font-display text-[32px] font-semibold">Where would you like to go?</h2>
            <div className="mt-5 grid gap-6 md:grid-cols-[1.25fr_1fr]">
              <svg viewBox="0 0 600 520" className="w-full rounded-[3px] bg-[#efe4cc]" role="img" aria-label="Floor plan of the mansion">
                <rect {...rect(X0, Z0, MANSION.verandahX, Z1)} fill="#d8c3a0" />
                <text x={sx(3.3)} y={sz(0)} transform={`rotate(-90 ${sx(3.3)} ${sz(0)})`} textAnchor="middle" className="fill-muted font-label text-[13px] uppercase tracking-[0.3em]">Street</text>
                <rect {...rect(MANSION.verandahX, Z0 + 1, MANSION.x0, Z1 - 1)} fill="#cfc5b4" />
                <rect {...rect(HALL.x0, -HALL.halfZ, HALL.x1, HALL.halfZ)} fill="#e6d6b4" stroke="#6b5644" />
                <rect {...rect(CORRIDOR.x0, -ROOM_NEAR, CORRIDOR.x1, ROOM_NEAR)} fill="#e6d6b4" stroke="#6b5644" />
                <rect {...rect(COURTYARD.x0, -COURTYARD.halfZ, COURTYARD.x1, COURTYARD.halfZ)} fill="#cfd8c4" stroke="#6b5644" strokeDasharray="4 3" />
                {[
                  ['Entrance', HALL_TELEPORT, (HALL.x0 + HALL.x1) / 2],
                  ['Courtyard', COURTYARD_TELEPORT, (COURTYARD.x0 + COURTYARD.x1) / 2],
                ].map(([label, t, cx]) => (
                  <g key={label as string} className="cursor-pointer" onClick={() => go(t as typeof HALL_TELEPORT)}>
                    <text x={sx(cx as number)} y={sz(0) + 4} textAnchor="middle" className="fill-ink font-display text-[15px] hover:fill-maroon">{label as string}</text>
                  </g>
                ))}
                <g className="group cursor-pointer" onClick={() => go(DINING_TELEPORT)} role="button" aria-label="Go to the dining hall">
                  <rect {...rect(DINING.x0, -DINING.halfZ, DINING.x1, DINING.halfZ)} fill="#e2c48e" stroke={zone === 'dining' ? '#6e1d1d' : '#6b5644'} strokeWidth={zone === 'dining' ? 4 : 1} className="transition group-hover:brightness-110" />
                  <text x={sx((DINING.x0 + DINING.x1) / 2)} y={sz(0) - 4} textAnchor="middle" className="fill-ink font-display text-[14px]">Dining</text>
                  <text x={sx((DINING.x0 + DINING.x1) / 2)} y={sz(0) + 12} textAnchor="middle" className="fill-ink font-display text-[14px]">hall</text>
                </g>
                <g className="cursor-pointer" onClick={() => go(FEATURED_TELEPORT)}>
                  <rect {...rect(CORRIDOR.x1 - 0.6, -7.5, CORRIDOR.x1, 7.5)} fill="#c9a24a" />
                  <text x={sx(CORRIDOR.x1 - 1.4)} y={sz(0)} transform={`rotate(-90 ${sx(CORRIDOR.x1 - 1.4)} ${sz(0)})`} textAnchor="middle" className="fill-maroon font-label text-[11px] uppercase tracking-[0.2em]">Featured</text>
                </g>
                {ROOMS.map((r) => {
                  const here = zone === `room:${r.category.slug}`;
                  return (
                    <g key={r.category.slug} className="group cursor-pointer" onClick={() => go(roomTeleport(r))} role="button" aria-label={`Go to ${r.category.name}`}>
                      <rect {...rect(r.x0, r.side * ROOM_NEAR, r.x1, r.side * ROOM_FAR)} fill={r.category.wall} stroke={here ? '#6e1d1d' : '#6b5644'} strokeWidth={here ? 4 : 1} className="transition group-hover:brightness-110" />
                      <foreignObject {...rect(r.x0, r.side * ROOM_NEAR, r.x1, r.side * ROOM_FAR)}>
                        <div className="flex h-full flex-col items-center justify-center p-1 text-center leading-tight">
                          <span className="rounded-[2px] bg-ivory/85 px-1.5 py-0.5 font-display text-[14px] font-semibold text-ink">{r.category.name.split(' & ')[0]}</span>
                          <span className="mt-1 rounded-[2px] bg-teak/70 px-1 text-[11px] text-ivory">{count(r.category.slug)} works</span>
                        </div>
                      </foreignObject>
                    </g>
                  );
                })}
                <rect x={sx(MANSION.x0) - 3} y={sz(-1)} width={6} height={sz(1) - sz(-1)} fill="#6e1d1d" />
              </svg>
              <div>
                <ul className="divide-y divide-sand">
                  {ROOMS.map((r) => (
                    <li key={r.category.slug} className="flex items-center justify-between gap-3 py-2.5">
                      <button className="group flex min-w-0 items-center gap-3 text-left" onClick={() => go(roomTeleport(r))}>
                        <span className="h-4 w-4 shrink-0 rounded-[2px] ring-1 ring-black/10" style={{ background: r.category.wall }} />
                        <span className="min-w-0">
                          <span className="block truncate font-display text-[18px] font-semibold group-hover:text-maroon">{r.category.name}</span>
                          <span className="block text-[12px] text-muted">
                            <span className="font-label uppercase tracking-[0.14em] text-[10.5px] text-maroon/80">{ROOM_KIND[r.category.slug].name}</span>
                            <span className="ml-2 font-tamil">{r.category.tamil}</span>
                          </span>
                        </span>
                      </button>
                      <Link to={`/gallery/${r.category.slug}`} onClick={close} className="shrink-0 text-[12px] text-maroon hover:underline">2D view</Link>
                    </li>
                  ))}
                </ul>
                <button className="group mt-3 flex w-full items-center gap-3 rounded-[3px] bg-white/50 px-3 py-2.5 text-left ring-1 ring-sand hover:ring-gold" onClick={() => go(DINING_TELEPORT)}>
                  <span className="h-4 w-4 shrink-0 rounded-[2px] bg-[#8a3a26] ring-1 ring-black/10" />
                  <span>
                    <span className="block font-display text-[18px] font-semibold group-hover:text-maroon">The Dining Hall</span>
                    <span className="block text-[12px] text-muted"><span className="font-tamil">விருந்து கூடம்</span> · a Chettinad feast laid on banana leaves</span>
                  </span>
                </button>
                <button className="btn-ghost mt-4 w-full" onClick={() => go(SPAWN)}>Back to the street</button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
