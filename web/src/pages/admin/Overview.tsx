import { useEffect, useState } from 'react';
import { formatINR } from '@shared/pricing';
import { categoryBySlug } from '@shared/categories';
import { adminApi, type Analytics } from '../../services/admin';
import { Loading, Notice } from '../../components/UI/PageShell';

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[3px] bg-white/60 p-4 ring-1 ring-sand">
      <p className="eyebrow text-muted">{label}</p>
      <p className="mt-1 font-display text-[30px] font-semibold tabular-nums leading-none">{value}</p>
    </div>
  );
}

/** Single-series bar chart: one hue, no legend, per-bar hover tooltip, table view below. */
function DailyRevenue({ daily }: { daily: Analytics['daily'] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...daily.map((d) => d.revenue_paise));
  const W = 720, H = 180, gap = 2, bw = (W - gap * (daily.length - 1)) / Math.max(1, daily.length);
  const h = hover !== null ? daily[hover] : null;
  return (
    <figure className="rounded-[3px] bg-white/60 p-4 ring-1 ring-sand">
      <figcaption className="mb-3 flex items-baseline justify-between">
        <span className="font-label text-[14px] uppercase tracking-[0.14em]">Paid revenue · last {daily.length} days</span>
        <span className="text-[13px] tabular-nums text-muted">{h ? `${new Date(h.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} · ${formatINR(h.revenue_paise)} · ${h.orders} order${h.orders === 1 ? '' : 's'}` : `Peak ${formatINR(max)}`}</span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H + 18}`} className="w-full" role="img" aria-label="Daily paid revenue" onMouseLeave={() => setHover(null)}>
        <line x1={0} x2={W} y1={H} y2={H} stroke="#d8c6a4" strokeWidth={1} />
        {daily.map((d, i) => {
          const bh = d.revenue_paise ? Math.max(3, (d.revenue_paise / max) * (H - 8)) : 0;
          const x = i * (bw + gap);
          return (
            <g key={d.date} onMouseEnter={() => setHover(i)}>
              <rect x={x} y={0} width={bw + gap} height={H} fill="transparent" />
              {bh > 0 && <path d={`M${x},${H} v${-(bh - 4)} q0,-4 4,-4 h${bw - 8} q4,0 4,4 v${bh - 4} z`} fill={hover === i ? '#5a1414' : '#7a1f1f'} />}
            </g>
          );
        })}
        {daily.length > 0 && [0, Math.floor(daily.length / 2), daily.length - 1].map((i) => (
          <text key={i} x={i * (bw + gap) + bw / 2} y={H + 14} fontSize={11} fill="#7a6a55" textAnchor="middle">{new Date(daily[i].date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</text>
        ))}
      </svg>
      <details className="mt-2 text-[13px]">
        <summary className="cursor-pointer text-muted">Show as table</summary>
        <table className="mt-2 w-full tabular-nums"><tbody>
          {daily.filter((d) => d.orders).map((d) => <tr key={d.date} className="border-t border-sand"><td className="py-1">{d.date}</td><td className="text-right">{d.orders}</td><td className="text-right">{formatINR(d.revenue_paise)}</td></tr>)}
        </tbody></table>
      </details>
    </figure>
  );
}

export function Overview() {
  const [data, setData] = useState<Analytics | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { adminApi.analytics().then(setData).catch((e) => setError(e.message)); }, []);
  if (error) return <Notice tone="error">{error}</Notice>;
  if (!data) return <Loading />;
  const catMax = Math.max(1, ...data.by_category.map((c) => c.revenue_paise));
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label="Paid revenue" value={formatINR(data.revenue_paise)} />
        <Tile label="Paid orders" value={String(data.paid_orders)} />
        <Tile label="Average order" value={formatINR(data.average_order_paise)} />
        <Tile label="Customers" value={String(data.customers)} />
      </div>
      <DailyRevenue daily={data.daily} />
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-[3px] bg-white/60 p-4 ring-1 ring-sand">
          <h3 className="mb-3 font-label text-[14px] uppercase tracking-[0.14em]">Revenue by room</h3>
          {data.by_category.length === 0 && <p className="text-[14px] text-muted">No paid orders yet.</p>}
          <ul className="space-y-2">
            {data.by_category.map((c) => (
              <li key={c.category} className="grid grid-cols-[110px_1fr_auto] items-center gap-3 text-[13px]" title={`${c.units} units`}>
                <span>{categoryBySlug(c.category)?.name ?? c.category}</span>
                <span className="h-3"><span className="block h-full rounded-r-[4px] bg-[#b08a3e]" style={{ width: `${(c.revenue_paise / catMax) * 100}%` }} /></span>
                <span className="tabular-nums">{formatINR(c.revenue_paise)}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-[3px] bg-white/60 p-4 ring-1 ring-sand">
          <h3 className="mb-3 font-label text-[14px] uppercase tracking-[0.14em]">Best sellers</h3>
          {data.top_photos.length === 0 && <p className="text-[14px] text-muted">No sales yet.</p>}
          <ol className="divide-y divide-sand text-[14px]">
            {data.top_photos.map((p, i) => <li key={p.photo_id} className="flex justify-between py-1.5"><span>{i + 1}. {p.title}</span><span className="tabular-nums text-muted">{p.units} · {formatINR(p.revenue_paise)}</span></li>)}
          </ol>
          <h3 className="mb-2 mt-5 font-label text-[14px] uppercase tracking-[0.14em]">Orders by status</h3>
          <div className="flex flex-wrap gap-2 text-[13px]">{Object.entries(data.by_status).map(([s, n]) => <span key={s} className="rounded-full bg-sand/60 px-3 py-1">{s.replace('_', ' ')} · {n}</span>)}</div>
        </section>
      </div>
    </div>
  );
}
