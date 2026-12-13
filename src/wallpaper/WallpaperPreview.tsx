import { useEffect, useRef, useState } from 'react';
import type { Word } from '../data/types';
import type { SavedPhoto, VisualMode } from '../db/schema';
import { strings } from '../i18n/strings';
import { toContent, wallpaperFileName } from './content';
import { wallpaperSize } from './layout';
import { canvasToBlob, ensureFonts, renderWallpaper } from './render';

type Drawable = CanvasImageSource & { width: number; height: number };

async function decode(blob: Blob): Promise<Drawable | null> {
  try {
    if (typeof createImageBitmap === 'function') return await createImageBitmap(blob);
    const url = URL.createObjectURL(blob);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  } catch {
    return null;
  }
}

function screenSize() {
  const s = typeof screen === 'undefined' ? null : screen;
  return wallpaperSize(s?.width ?? 0, s?.height ?? 0, window.devicePixelRatio || 1);
}

interface Props {
  word: Word;
  mode: VisualMode;
  photo: SavedPhoto | null;
  /** Çizim bitince paylaşılacak dosya (hazır değilse null). */
  onFile: (file: File | null) => void;
}

/** Duvar kağıdını tuvale çizer ve paylaşıma hazır dosyayı üretir. */
export function WallpaperPreview({ word, mode, photo, onFile }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);
  const [size] = useState(screenSize);
  const onFileRef = useRef(onFile);
  onFileRef.current = onFile;

  useEffect(() => {
    let cancelled = false;
    onFileRef.current(null);
    setFailed(false);
    void (async () => {
      await ensureFonts();
      const image = mode === 'photo' && photo ? await decode(photo.blob) : null;
      const el = canvas.current;
      if (cancelled || !el) return;
      try {
        const drawn: VisualMode = image ? 'photo' : 'text';
        renderWallpaper(el, { content: toContent(word, image ? photo : null), mode: drawn, width: size.width, height: size.height, image });
        const blob = await canvasToBlob(el, drawn);
        if (!cancelled) onFileRef.current(new File([blob], wallpaperFileName(word, drawn), { type: blob.type }));
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [word, mode, photo, size]);

  return (
    <>
      <canvas
        ref={canvas}
        className="wp-canvas"
        role="img"
        aria-label={strings.wallpaper.preview(word.word)}
        style={{ aspectRatio: `${size.width} / ${size.height}` }}
      />
      {failed && <div className="card small">{strings.wallpaper.errors.render}</div>}
    </>
  );
}
