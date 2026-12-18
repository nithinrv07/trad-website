import { useState, type FormEvent } from 'react';
import type { Address } from '@shared/types';

const STATES = ['Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'];

export const emptyAddress = (): Address => ({ label: 'Home', full_name: '', phone: '', line1: '', line2: '', city: '', state: 'Tamil Nadu', postal_code: '', country: 'India', is_default: false });

export function validateAddress(a: Address): Partial<Record<keyof Address, string>> {
  const e: Partial<Record<keyof Address, string>> = {};
  if (!a.full_name.trim()) e.full_name = 'Enter the recipient’s name';
  if (!/^[6-9]\d{9}$/.test(a.phone.replace(/\D/g, '').slice(-10))) e.phone = 'Enter a 10-digit mobile number';
  if (!a.line1.trim()) e.line1 = 'Enter the street address';
  if (!a.city.trim()) e.city = 'Enter the city';
  if (!/^\d{6}$/.test(a.postal_code.trim())) e.postal_code = 'PIN codes have 6 digits';
  return e;
}

export function AddressForm({ initial, submitLabel, onSubmit, onCancel, busy, extra }: {
  initial?: Address;
  submitLabel: string;
  onSubmit: (a: Address) => void | Promise<void>;
  onCancel?: () => void;
  busy?: boolean;
  extra?: React.ReactNode;
}) {
  const [a, setA] = useState<Address>(initial ?? emptyAddress());
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const errors = validateAddress(a);
  const show = (k: keyof Address) => (touched[k] ? errors[k] : undefined);
  const field = (k: keyof Address, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className={props.className}>
      <label className="label" htmlFor={`addr-${k}`}>{label}</label>
      <input id={`addr-${k}`} className={`field ${show(k) ? 'border-maroon' : ''}`} value={(a[k] as string) ?? ''}
        onChange={(e) => setA({ ...a, [k]: e.target.value })} onBlur={() => setTouched({ ...touched, [k]: true })}
        aria-invalid={Boolean(show(k))} aria-describedby={show(k) ? `addr-${k}-err` : undefined} {...props} />
      {show(k) && <p id={`addr-${k}-err`} className="mt-1 text-[12px] text-maroon">{show(k)}</p>}
    </div>
  );
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched({ full_name: true, phone: true, line1: true, city: true, postal_code: true });
    if (Object.keys(errors).length) return;
    await onSubmit({ ...a, phone: a.phone.replace(/\D/g, '').slice(-10), postal_code: a.postal_code.trim() });
  };
  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
      {field('full_name', 'Full name', { autoComplete: 'name', className: 'sm:col-span-1' })}
      {field('phone', 'Mobile number', { autoComplete: 'tel', inputMode: 'tel' })}
      {field('line1', 'Address', { autoComplete: 'address-line1', className: 'sm:col-span-2' })}
      {field('line2', 'Landmark, area (optional)', { autoComplete: 'address-line2', className: 'sm:col-span-2' })}
      {field('city', 'City', { autoComplete: 'address-level2' })}
      <div>
        <label className="label" htmlFor="addr-state">State</label>
        <select id="addr-state" className="field" value={a.state} onChange={(e) => setA({ ...a, state: e.target.value })} autoComplete="address-level1">
          {STATES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      {field('postal_code', 'PIN code', { autoComplete: 'postal-code', inputMode: 'numeric', maxLength: 6 })}
      {field('label', 'Label (optional)', { placeholder: 'Home, Office…' })}
      <label className="flex items-center gap-2 text-[14px] sm:col-span-2">
        <input type="checkbox" checked={Boolean(a.is_default)} onChange={(e) => setA({ ...a, is_default: e.target.checked })} className="accent-[#6e1d1d]" />
        Make this my default address
      </label>
      {extra}
      <div className="flex gap-3 sm:col-span-2">
        <button className="btn-maroon" disabled={busy}>{busy ? 'Saving…' : submitLabel}</button>
        {onCancel && <button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}

export function AddressText({ a }: { a: Address }) {
  return (
    <span className="text-[14px] leading-relaxed">
      <span className="font-medium">{a.full_name}</span> · {a.phone}<br />
      {a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />
      {a.city}, {a.state} {a.postal_code}
    </span>
  );
}
