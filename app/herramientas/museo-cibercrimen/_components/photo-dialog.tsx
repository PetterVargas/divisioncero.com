'use client';

import { useCallback, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, X } from 'lucide-react';
import { Dialog as DialogPrimitive } from 'radix-ui';

import type { GalleryPhoto } from '../_lib/types';

const imageUrl = (photo: GalleryPhoto) => `/herramientas/museo-cibercrimen/${photo.id}.webp`;

/** Distancia mínima (px) de un deslizamiento horizontal para cambiar de foto. */
const SWIPE_THRESHOLD = 50;

/**
 * Visor a pantalla completa: la foto ocupa todo el espacio disponible, con flechas
 * (y ← / → del teclado, o deslizar en móvil) para recorrer la galería en círculo.
 */
export function PhotoDialog({
  photos,
  index,
  onIndexChange,
  onClose,
}: {
  photos: GalleryPhoto[];
  index: number | null;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}) {
  const photo = index !== null ? photos[index] : null;
  const total = photos.length;
  const touchStartX = useRef<number | null>(null);

  const go = useCallback(
    (step: number) => {
      if (index === null || total === 0) return;
      onIndexChange((index + step + total) % total);
    },
    [index, total, onIndexChange],
  );

  useEffect(() => {
    if (index === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') go(1);
      else if (event.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, go]);

  // Precarga la foto anterior y la siguiente para que el cambio sea inmediato.
  useEffect(() => {
    if (index === null || total < 2) return;
    for (const step of [1, -1]) {
      const img = new Image();
      img.src = imageUrl(photos[(index + step + total) % total]);
    }
  }, [index, photos, total]);

  const arrowClass =
    'absolute top-1/2 z-10 -translate-y-1/2 rounded-full p-2 text-white/70 transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none';

  return (
    <DialogPrimitive.Root open={photo !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/95" />
        <DialogPrimitive.Content
          className="fixed inset-0 z-50 flex flex-col items-center justify-center px-4 py-14 outline-none sm:px-20"
          onTouchStart={(event) => {
            touchStartX.current = event.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(event) => {
            const start = touchStartX.current;
            const end = event.changedTouches[0]?.clientX;
            touchStartX.current = null;
            if (start === null || end === undefined) return;
            const delta = end - start;
            if (Math.abs(delta) > SWIPE_THRESHOLD) go(delta < 0 ? 1 : -1);
          }}
        >
          {photo && (
            <>
              <DialogPrimitive.Title className="sr-only">{photo.alt}</DialogPrimitive.Title>
              <DialogPrimitive.Description className="sr-only">
                Foto {index! + 1} de {total} del Museo del Cibercrimen, cortesía de Unsplash.
              </DialogPrimitive.Description>

              <img
                key={photo.id}
                src={imageUrl(photo)}
                alt={photo.alt}
                width={photo.width}
                height={photo.height}
                className="animate-in fade-in-0 h-auto max-h-[calc(100dvh-10rem)] w-auto max-w-full rounded-lg object-contain duration-200"
              />

              <div className="mt-3 flex flex-col items-center gap-1 text-center text-sm text-white/70">
                {total > 1 && (
                  <span className="text-xs tabular-nums text-white/50">
                    {index! + 1} / {total}
                  </span>
                )}
                <p>
                  Foto de{' '}
                  <a
                    href={photo.credit.profileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white underline underline-offset-2"
                  >
                    {photo.credit.name}
                  </a>{' '}
                  en{' '}
                  <a
                    href="https://unsplash.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white underline underline-offset-2"
                  >
                    Unsplash
                  </a>
                  {' · '}
                  <a
                    href={photo.unsplashUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 hover:text-white"
                  >
                    Ver original
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </p>
              </div>

              {total > 1 && (
                <>
                  <button type="button" onClick={() => go(-1)} aria-label="Foto anterior" className={`${arrowClass} left-2 sm:left-6`}>
                    <ChevronLeft className="h-8 w-8" />
                  </button>
                  <button type="button" onClick={() => go(1)} aria-label="Foto siguiente" className={`${arrowClass} right-2 sm:right-6`}>
                    <ChevronRight className="h-8 w-8" />
                  </button>
                </>
              )}

              <DialogPrimitive.Close
                aria-label="Cerrar"
                className="absolute top-3 right-3 z-10 rounded-full p-2 text-white/70 transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none sm:top-5 sm:right-6"
              >
                <X className="h-7 w-7" />
              </DialogPrimitive.Close>
            </>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
