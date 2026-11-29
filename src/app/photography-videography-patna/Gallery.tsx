'use client';

import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';
import PublicPhoto from '@/components/PublicPhoto';
import type { Filter, gallery } from './content';
import styles from './page.module.css';

type GalleryItem = (typeof gallery)[number];

export default function Gallery({ items, filters }: { items: GalleryItem[]; filters: readonly Filter[] }) {
  const [filter, setFilter] = useState<Filter>('All');
  const [selected, setSelected] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const visible = items.filter(item => filter === 'All' || item.category === filter);
  const current = selected === null ? undefined : visible[selected];

  function move(offset: number) {
    setSelected(index => index === null ? index : (index + offset + visible.length) % visible.length);
  }

  return (
    <>
      <div className={styles.filters} role="group" aria-label="Filter sample portfolio">
        {filters.map(category => (
          <button key={category} type="button" aria-pressed={filter === category} onClick={() => setFilter(category)}>
            {category}
          </button>
        ))}
      </div>
      <p className={styles.visuallyHidden} role="status">{visible.length} sample images shown</p>
      <div className={styles.masonry} key={filter}>
        {visible.map((item, index) => (
          <button
            type="button"
            key={item.id}
            className={styles.galleryItem}
            aria-label={'Enlarge sample image: ' + item.alt}
            onClick={() => {
              setSelected(index);
              dialog.current?.showModal();
            }}
          >
            <PublicPhoto photo={item.photo} alt={item.alt} sizes="(max-width: 520px) 44vw, (max-width: 840px) 45vw, (max-width: 1260px) 30vw, 385px" />
            <span className={styles.galleryCaption}>
              <span><small>{item.category}</small>{item.title}</span>
              <Maximize2 size={18} aria-hidden="true" />
            </span>
          </button>
        ))}
      </div>
      <dialog
        ref={dialog}
        className={styles.viewer}
        aria-label="Sample portfolio image preview"
        onClose={() => setSelected(null)}
        onKeyDown={event => {
          if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            move(event.key === 'ArrowLeft' ? -1 : 1);
          }
        }}
      >
        <button type="button" className={styles.viewerClose} aria-label="Close preview" onClick={() => dialog.current?.close()}>
          <X aria-hidden="true" />
        </button>
        {current && (
          <figure
            className={styles.viewerFigure}
            onTouchStart={({ touches }) => {
              touchStart.current = { x: touches[0].clientX, y: touches[0].clientY };
            }}
            onTouchCancel={() => { touchStart.current = null; }}
            onTouchEnd={({ changedTouches }) => {
              const start = touchStart.current;
              touchStart.current = null;
              if (!start) return;
              const dx = changedTouches[0].clientX - start.x;
              const dy = changedTouches[0].clientY - start.y;
              if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? -1 : 1);
            }}
          >
            <PublicPhoto photo={current.photo} alt={current.alt} sizes="(max-width: 640px) 90vw, 85vw" />
            <figcaption aria-live="polite">{current.title} · {(selected ?? 0) + 1} of {visible.length}</figcaption>
          </figure>
        )}
        <div className={styles.viewerControls}>
          <button type="button" aria-label="Previous image" disabled={visible.length < 2} onClick={() => move(-1)}>
            <ChevronLeft aria-hidden="true" />
          </button>
          <button type="button" aria-label="Next image" disabled={visible.length < 2} onClick={() => move(1)}>
            <ChevronRight aria-hidden="true" />
          </button>
        </div>
      </dialog>
    </>
  );
}
