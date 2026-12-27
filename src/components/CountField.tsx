'use client';

import { useId, useState } from 'react';
import { Minus, Plus } from 'lucide-react';

/** Whole-number stepper. Typing "01" becomes 1, and an emptied box returns to its last value. */
export default function CountField({ label, value, min, max, disabled = false, note, onChange }: {
  label: string; value: number; min: number; max: number; disabled?: boolean; note?: string; onChange: (value: number) => void;
}) {
  const id = useId();
  const [empty, setEmpty] = useState(false);
  const clamp = (next: number) => Math.min(max, Math.max(min, next));

  function type(text: string) {
    const digits = text.replace(/\D/g, '').slice(0, 3);
    setEmpty(!digits);
    if (digits) onChange(Number(digits));
  }

  function step(change: number) {
    setEmpty(false);
    onChange(clamp(value + change));
  }

  return <div className="field">
    <label htmlFor={id}>{label}</label>
    <div className="stepper">
      <button type="button" aria-label={`Fewer ${label.toLowerCase()}`} disabled={disabled || value <= min} onClick={() => step(-1)}><Minus size={16} /></button>
      <input id={id} type="text" inputMode="numeric" autoComplete="off" role="spinbutton" aria-valuenow={value} aria-valuemin={min} aria-valuemax={max}
        aria-describedby={note ? `${id}-note` : undefined} disabled={disabled} value={empty ? '' : String(value)}
        onChange={event => type(event.target.value)}
        onBlur={() => { setEmpty(false); if (value !== clamp(value)) onChange(clamp(value)); }}
        onKeyDown={event => {
          if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
          event.preventDefault();
          step(event.key === 'ArrowUp' ? 1 : -1);
        }} />
      <button type="button" aria-label={`More ${label.toLowerCase()}`} disabled={disabled || value >= max} onClick={() => step(1)}><Plus size={16} /></button>
    </div>
    {note && <small id={`${id}-note`}>{note}</small>}
  </div>;
}
