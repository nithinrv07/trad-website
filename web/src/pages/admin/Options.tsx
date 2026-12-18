import { useEffect, useState } from 'react';
import type { FrameOption, PrintSize } from '@shared/types';
import { adminApi } from '../../services/admin';
import { useUI } from '../../store/ui';
import { Loading, Notice } from '../../components/UI/PageShell';

const toast = (m: string, t: 'success' | 'error' = 'success') => useUI.getState().toast(m, t);
const num = (v: string) => (v === '' ? NaN : Number(v));

function SizeRow({ s, onSaved }: { s: PrintSize; onSaved: () => void }) {
  const [d, setD] = useState(s);
  const dirty = JSON.stringify(d) !== JSON.stringify(s);
  const save = async () => {
    if (!d.id || !d.label || !(d.price_multiplier > 0) || !(d.frame_multiplier > 0)) return toast('Fill in id, label and positive multipliers.', 'error');
    try { await adminApi.saveSize(d); toast(`Saved ${d.label}`); onSaved(); } catch (e) { toast(e instanceof Error ? e.message : 'Save failed', 'error'); }
  };
  const del = async () => {
    if (!confirm(`Delete the ${s.label} size? Set it inactive instead if it has been ordered before.`)) return;
    try { await adminApi.deleteSize(s.id); onSaved(); } catch (e) { toast(e instanceof Error ? e.message : 'Delete failed', 'error'); }
  };
  const inp = (k: keyof PrintSize, w = 'w-28', n = false) => (
    <input aria-label={k} className={`field !py-1.5 ${w}`} value={Number.isNaN(d[k]) ? '' : String(d[k])} onChange={(e) => setD({ ...d, [k]: n ? num(e.target.value) : e.target.value })} />
  );
  return (
    <tr className="border-t border-sand">
      <td className="p-2">{inp('id')}</td><td className="p-2">{inp('label')}</td>
      <td className="p-2">{inp('width_in', 'w-16', true)}</td><td className="p-2">{inp('height_in', 'w-16', true)}</td>
      <td className="p-2">{inp('price_multiplier', 'w-16', true)}</td><td className="p-2">{inp('frame_multiplier', 'w-16', true)}</td>
      <td className="p-2">{inp('sort', 'w-14', true)}</td>
      <td className="p-2"><input type="checkbox" aria-label="Active" checked={d.active} onChange={(e) => setD({ ...d, active: e.target.checked })} /></td>
      <td className="whitespace-nowrap p-2 text-[13px]"><button className="text-maroon disabled:opacity-40" disabled={!dirty} onClick={save}>Save</button><button className="ml-3 text-muted hover:text-maroon" onClick={del}>Delete</button></td>
    </tr>
  );
}

function FrameRow({ f, onSaved }: { f: FrameOption; onSaved: () => void }) {
  const [d, setD] = useState({ ...f, price: String(f.base_price_paise / 100) });
  const save = async () => {
    const base_price_paise = Math.round(Number(d.price) * 100);
    if (!d.id || !d.name || !(base_price_paise > 0)) return toast('Fill in id, name and a price.', 'error');
    const { price: _p, ...rest } = d;
    void _p;
    try { await adminApi.saveFrame({ ...rest, base_price_paise }); toast(`Saved ${d.name}`); onSaved(); } catch (e) { toast(e instanceof Error ? e.message : 'Save failed', 'error'); }
  };
  const del = async () => {
    if (!confirm(`Delete the ${f.name} frame? Set it inactive instead if it has been ordered before.`)) return;
    try { await adminApi.deleteFrame(f.id); onSaved(); } catch (e) { toast(e instanceof Error ? e.message : 'Delete failed', 'error'); }
  };
  return (
    <tr className="border-t border-sand align-top">
      <td className="p-2"><input aria-label="id" className="field !py-1.5" value={d.id} onChange={(e) => setD({ ...d, id: e.target.value })} /></td>
      <td className="p-2"><input aria-label="name" className="field !py-1.5" value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} />
        <input aria-label="description" className="field mt-1 !py-1.5 text-[13px]" value={d.description} onChange={(e) => setD({ ...d, description: e.target.value })} /></td>
      <td className="p-2"><select aria-label="finish" className="field !py-1.5" value={d.finish} onChange={(e) => setD({ ...d, finish: e.target.value as FrameOption['finish'] })}>{['wood', 'gold', 'black', 'ivory', 'rosewood'].map((x) => <option key={x}>{x}</option>)}</select></td>
      <td className="p-2"><input aria-label="colour" type="color" value={d.color} onChange={(e) => setD({ ...d, color: e.target.value })} className="h-9 w-12" /></td>
      <td className="p-2"><input aria-label="moulding cm" className="field !py-1.5" value={String(d.moulding_cm)} onChange={(e) => setD({ ...d, moulding_cm: num(e.target.value) })} /></td>
      <td className="p-2"><input aria-label="price" className="field !py-1.5" value={d.price} onChange={(e) => setD({ ...d, price: e.target.value })} /></td>
      <td className="p-2"><input type="checkbox" aria-label="Active" checked={d.active} onChange={(e) => setD({ ...d, active: e.target.checked })} /></td>
      <td className="whitespace-nowrap p-2 text-[13px]"><button className="text-maroon" onClick={save}>Save</button><button className="ml-3 text-muted hover:text-maroon" onClick={del}>Delete</button></td>
    </tr>
  );
}

export function Options() {
  const [sizes, setSizes] = useState<PrintSize[] | null>(null);
  const [frames, setFrames] = useState<FrameOption[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [v, setV] = useState(0);
  const reload = () => Promise.all([adminApi.sizes(), adminApi.frames()]).then(([s, f]) => { setSizes(s.sizes); setFrames(f.frames); setV((n) => n + 1); }).catch((e) => setError(e.message));
  useEffect(() => void reload(), []);
  if (error) return <Notice tone="error">{error}</Notice>;
  if (!sizes || !frames) return <Loading />;
  const th = 'p-2 text-left font-label text-[12px] uppercase tracking-[0.12em]';
  return (
    <div className="space-y-8">
      <section>
        <div className="mb-2 flex items-center justify-between"><h3 className="font-display text-[24px] font-semibold">Print sizes</h3>
          <button className="btn-ghost" onClick={() => setSizes([...sizes, { id: '', label: '', width_in: 0, height_in: 0, price_multiplier: 1, frame_multiplier: 1, sort: sizes.length + 1, active: true }])}>Add size</button></div>
        <p className="mb-3 text-[13px] text-muted">Print price = base price × price multiplier. Frame price = frame price × frame multiplier.</p>
        <div className="overflow-x-auto rounded-[3px] bg-white/60 ring-1 ring-sand"><table className="w-full min-w-[820px] text-[14px]">
          <thead className="bg-sand/50"><tr>{['Id', 'Label', 'W in', 'H in', 'Price ×', 'Frame ×', 'Sort', 'Active', ''].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
          <tbody>{sizes.map((s, i) => <SizeRow key={`${v}-${s.id || i}`} s={s} onSaved={reload} />)}</tbody></table></div>
      </section>
      <section>
        <div className="mb-2 flex items-center justify-between"><h3 className="font-display text-[24px] font-semibold">Frames</h3>
          <button className="btn-ghost" onClick={() => setFrames([...frames, { id: '', name: '', description: '', color: '#6b4226', finish: 'wood', moulding_cm: 3, base_price_paise: 150000, sort: frames.length + 1, active: true }])}>Add frame</button></div>
        <div className="overflow-x-auto rounded-[3px] bg-white/60 ring-1 ring-sand"><table className="w-full min-w-[900px] text-[14px]">
          <thead className="bg-sand/50"><tr>{['Id', 'Name & description', 'Finish', 'Colour', 'Moulding cm', 'Price ₹ (8×10)', 'Active', ''].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
          <tbody>{frames.map((f, i) => <FrameRow key={`${v}-${f.id || i}`} f={f} onSaved={reload} />)}</tbody></table></div>
      </section>
    </div>
  );
}
