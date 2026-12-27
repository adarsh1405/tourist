'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { X } from 'lucide-react';
import { catalog } from '@/utils/travel';

const photos = [
  ...catalog.destinations.map(item => ({ title: item.name, category: item.category, image: item.image, description: item.description })),
  ...catalog.experiences.map(item => ({ title: item.title, category: 'Art & everyday life', image: item.image, description: item.description })),
];

export default function Gallery() {
  const [category, setCategory] = useState('All');
  const [selected, setSelected] = useState<(typeof photos)[number] | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const categories = ['All', ...new Set(photos.map(photo => photo.category))];
  const filtered = photos.filter(photo => category === 'All' || photo.category === category);
  return <div className="container page-section"><div className="page-intro"><span className="eyebrow">POSTCARDS FROM ODISHA</span><h1>A place worth a closer look.</h1><p>Stone, water, colour and craft. A glimpse of the worlds waiting for you.</p></div>
    <div className="filter-chips" aria-label="Photo categories">{categories.map(item => <button key={item} className={`chip ${item === category ? 'active' : ''}`} aria-pressed={item === category} onClick={() => setCategory(item)}>{item}</button>)}</div>
    <p className="inline-note" aria-live="polite">{filtered.length} photographs</p>
    <div className="gallery-grid">{filtered.map(photo => <button className="gallery-item" key={`${photo.image}-${photo.title}`} onClick={() => { setSelected(photo); dialog.current?.showModal(); }} aria-label={`View ${photo.title}`}><span><Image src={photo.image} alt={photo.description} fill sizes="(max-width: 480px) 100vw, (max-width: 800px) 50vw, 33vw" /></span><div><span className="eyebrow">{photo.category}</span><h2>{photo.title}</h2><p>{photo.description}</p></div></button>)}</div>
    <details className="fleet-credits" id="photo-credits"><summary>Photo credits & licenses<span>+</span></summary>
      <ul>{catalog.photoCredits.map(photo => <li key={photo.source}><a href={photo.source} target="_blank" rel="noopener noreferrer">{photo.title}</a> by {photo.author} · <a href={photo.licenseUrl} target="_blank" rel="noopener noreferrer">{photo.license}</a></li>)}</ul>
      <p>Photos resized or cropped and converted to WebP; display crops vary by screen size. Each remains available under its linked license. No endorsement by the photographers is implied.</p>
    </details>
    <dialog className="gallery-dialog" ref={dialog} aria-labelledby="photo-title" onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <div className="dialog-heading"><h2 id="photo-title">{selected?.title}</h2><button className="icon-button" autoFocus aria-label="Close photo" onClick={() => dialog.current?.close()}><X /></button></div>
      {selected && <><div className="dialog-image"><Image src={selected.image} alt={selected.description} fill sizes="90vw" /></div><p>{selected.description}</p></>}
    </dialog>
  </div>;
}
