'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import { Check, X } from 'lucide-react';
import PriceChange from './PriceChange';

export interface Choice {
  id: string;
  title: string;
  description: string;
  detail?: string;
  image?: { src: string; alt: string; position: string };
  change: number | null;
}

export default function ChoiceDialog({ title, note, choices, selected, onSelect, onClose }: {
  title: string; note: string; choices: Choice[]; selected: string; onSelect: (id: string) => void; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  return <dialog className="choice-dialog" ref={dialog} aria-labelledby="choice-title" onClose={onClose}
    onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
    <div className="dialog-heading"><h2 id="choice-title">{title}</h2><button type="button" className="icon-button" aria-label="Close" onClick={() => dialog.current?.close()}><X /></button></div>
    <p>{note}</p>
    <ul>{choices.map(choice => {
      const current = choice.id === selected;
      return <li key={choice.id} className={current ? 'selected' : ''}>
        {choice.image && <span className="choice-photo"><Image src={choice.image.src} alt={choice.image.alt} fill sizes="120px" style={{ objectPosition: choice.image.position }} /></span>}
        <div><h3>{choice.title}</h3><p>{choice.description}</p>{choice.detail && <small>{choice.detail}</small>}</div>
        {current
          ? <span className="current-choice"><Check size={15} />Selected</span>
          : <button type="button" className="button button-outline" aria-label={`Select ${choice.title}`} onClick={() => { onSelect(choice.id); dialog.current?.close(); }}><PriceChange amount={choice.change} />Select</button>}
      </li>;
    })}</ul>
  </dialog>;
}
