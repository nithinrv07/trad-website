import { useEffect, useState } from 'react';
import { CATEGORIES } from '@shared/categories';
import type { Format } from '@shared/types';
import { formatINR } from '@shared/pricing';
import { adminApi, type AdminPhoto } from '../../services/admin';
import { useUI } from '../../store/ui';
import { Loading, Notice } from '../../components/UI/PageShell';

const FORMATS: Format[] = ['digital', 'print', 'framed'];
const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').slice(0, 80);

function PhotoForm({ photo, onDone }: { photo: AdminPhoto | null; onDone: (changed: boolean) => void }) {
  const [f, setF] = useState(() => ({
    title: photo?.title ?? '', slug: photo?.slug ?? '', photographer: photo?.photographer ?? '', category: photo?.category ?? 'heritage',
    location: photo?.location ?? '', year: photo?.year ? String(photo.year) : '', description: photo?.description ?? '', story: photo?.story ?? '',
    base: photo ? String(photo.base_price_paise / 100) : '2500', digital: photo ? String(photo.digital_price_paise / 100) : '1200',
    formats: photo?.formats ?? FORMATS, is_featured: photo?.is_featured ?? false, is_published: photo?.is_published ?? true, sort: String(photo?.sort ?? 0),
  }));
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((s) => ({ ...s, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const base = Math.round(Number(f.base) * 100), digital = Math.round(Number(f.digital) * 100);
    if (!f.title.trim()) return setError('Give the photograph a title.');
    if (!photo && !file) return setError('Choose the high-resolution image file to upload.');
    if (!(base > 0) || !(digital > 0)) return setError('Prices must be more than ₹0.');
    if (!f.formats.length) return setError('Offer at least one format.');
    const fd = new FormData();
    fd.set('title', f.title.trim());
    fd.set('slug', f.slug.trim() || slugify(f.title));
    fd.set('photographer', f.photographer.trim());
    fd.set('category', f.category);
    fd.set('location', f.location.trim());
    if (f.year) fd.set('year', f.year);
    fd.set('description', f.description.trim());
    fd.set('story', f.story.trim());
    fd.set('base_price_paise', String(base));
    fd.set('digital_price_paise', String(digital));
    fd.set('formats', JSON.stringify(f.formats));
    fd.set('is_featured', String(f.is_featured));
    fd.set('is_published', String(f.is_published));
    fd.set('sort', f.sort || '0');
    if (file) fd.set('image', file);
    setBusy(true);
    try {
      if (photo) await adminApi.updatePhoto(photo.id, fd);
      else await adminApi.createPhoto(fd);
      useUI.getState().toast(photo ? 'Photograph updated' : 'Photograph uploaded', 'success');
      onDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Saving failed.');
    } finally {
      setBusy(false);
    }
  };

  const field = (k: 'title' | 'slug' | 'photographer' | 'location' | 'year' | 'base' | 'digital' | 'sort', label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div><label className="label" htmlFor={`pf-${k}`}>{label}</label><input id={`pf-${k}`} className="field" value={f[k]} onChange={(e) => set(k, e.target.value)} {...props} /></div>
  );
  return (
    <form onSubmit={submit} className="space-y-4 rounded-[3px] bg-white/60 p-5 ring-1 ring-sand">
      <h3 className="font-display text-[24px] font-semibold">{photo ? `Edit “${photo.title}”` : 'Upload a photograph'}</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        {field('title', 'Title', { required: true })}
        {field('slug', 'URL slug', { placeholder: f.title ? slugify(f.title) : 'auto from title' })}
        {field('photographer', 'Photographer')}
        <div><label className="label" htmlFor="pf-cat">Room</label>
          <select id="pf-cat" className="field" value={f.category} onChange={(e) => set('category', e.target.value as typeof f.category)}>
            {CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select></div>
        {field('location', 'Location')}
        {field('year', 'Year', { inputMode: 'numeric' })}
        {field('base', 'Print base price (₹, at 8×10)', { inputMode: 'decimal' })}
        {field('digital', 'Digital licence price (₹)', { inputMode: 'decimal' })}
      </div>
      <div><label className="label" htmlFor="pf-desc">Short description</label><textarea id="pf-desc" rows={2} className="field" value={f.description} onChange={(e) => set('description', e.target.value)} /></div>
      <div><label className="label" htmlFor="pf-story">Story behind the photograph</label><textarea id="pf-story" rows={4} className="field" value={f.story} onChange={(e) => set('story', e.target.value)} /></div>
      <fieldset className="flex flex-wrap gap-5 text-[14px]">
        <legend className="label">Formats and visibility</legend>
        {FORMATS.map((fm) => (
          <label key={fm} className="flex items-center gap-2"><input type="checkbox" checked={f.formats.includes(fm)} onChange={(e) => set('formats', e.target.checked ? [...f.formats, fm] : f.formats.filter((x) => x !== fm))} /> {fm}</label>
        ))}
        <label className="flex items-center gap-2"><input type="checkbox" checked={f.is_featured} onChange={(e) => set('is_featured', e.target.checked)} /> Featured</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={f.is_published} onChange={(e) => set('is_published', e.target.checked)} /> Published</label>
      </fieldset>
      <div>
        <label className="label" htmlFor="pf-file">{photo ? 'Replace image (optional)' : 'High-resolution image'}</label>
        <input id="pf-file" type="file" accept="image/jpeg,image/png,image/tiff,image/webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="text-[14px]" />
        <p className="mt-1 text-[12px] text-muted">The original is stored privately for digital delivery; the server makes the watermark-free preview and thumbnail.</p>
      </div>
      {error && <Notice tone="error">{error}</Notice>}
      <div className="flex gap-3"><button className="btn-maroon" disabled={busy}>{busy ? 'Saving…' : photo ? 'Save changes' : 'Upload photograph'}</button><button type="button" className="btn-ghost" onClick={() => onDone(false)}>Cancel</button></div>
    </form>
  );
}

export function Photos() {
  const [list, setList] = useState<AdminPhoto[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<AdminPhoto | 'new' | null>(null);
  const reload = () => adminApi.photos().then((r) => setList(r.photos)).catch((e) => setError(e.message));
  useEffect(() => void reload(), []);
  const remove = async (p: AdminPhoto) => {
    if (!confirm(`Delete “${p.title}”? Orders that include it keep their records.`)) return;
    try { await adminApi.deletePhoto(p.id); await reload(); } catch (e) { useUI.getState().toast(e instanceof Error ? e.message : 'Delete failed', 'error'); }
  };
  const toggle = async (p: AdminPhoto, key: 'is_featured' | 'is_published') => {
    const fd = new FormData();
    fd.set(key, String(!p[key]));
    try { await adminApi.updatePhoto(p.id, fd); await reload(); } catch (e) { useUI.getState().toast(e instanceof Error ? e.message : 'Update failed', 'error'); }
  };
  if (error) return <Notice tone="error">{error}</Notice>;
  if (!list) return <Loading />;
  if (editing) return <PhotoForm photo={editing === 'new' ? null : editing} onDone={(changed) => { setEditing(null); if (changed) void reload(); }} />;
  const samples = list.filter((p) => p.is_sample).length;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[14px] text-muted">{list.length} photographs{samples ? ` · ${samples} sample records (unpublish or delete them once your own work is uploaded)` : ''}</p>
        <button className="btn-maroon" onClick={() => setEditing('new')}>Upload photograph</button>
      </div>
      <div className="overflow-x-auto rounded-[3px] ring-1 ring-sand">
        <table className="w-full min-w-[760px] bg-white/60 text-[14px]">
          <thead className="bg-sand/50 text-left font-label text-[12px] uppercase tracking-[0.12em]"><tr><th className="p-3">Photograph</th><th>Room</th><th>Print from</th><th>Digital</th><th>Featured</th><th>Published</th><th /></tr></thead>
          <tbody>
            {list.map((p) => (
              <tr key={p.id} className="border-t border-sand">
                <td className="flex items-center gap-3 p-3"><img src={p.thumb_url} alt="" className="h-11 w-11 object-cover" /><span><span className="font-medium">{p.title}</span>{p.is_sample && <span className="ml-2 rounded bg-maroon/10 px-1.5 text-[11px] text-maroon">SAMPLE</span>}<span className="block text-[12px] text-muted">{p.photographer}</span></span></td>
                <td>{p.category}</td>
                <td className="tabular-nums">{formatINR(p.base_price_paise)}</td>
                <td className="tabular-nums">{formatINR(p.digital_price_paise)}</td>
                <td><input type="checkbox" aria-label={`Featured: ${p.title}`} checked={p.is_featured} onChange={() => toggle(p, 'is_featured')} /></td>
                <td><input type="checkbox" aria-label={`Published: ${p.title}`} checked={p.is_published} onChange={() => toggle(p, 'is_published')} /></td>
                <td className="whitespace-nowrap pr-3 text-right text-[13px]"><button className="text-maroon hover:underline" onClick={() => setEditing(p)}>Edit</button><button className="ml-3 text-muted hover:text-maroon" onClick={() => remove(p)}>Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
