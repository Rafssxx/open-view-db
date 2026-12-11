import { useRef } from 'react';

export function ResizeHandle({ side, size, onResize }: {
  side: 'left' | 'right'; size: number; onResize: (size: number) => void;
}) {
  const pointer = useRef<{ x: number; size: number } | null>(null);
  const sign = side === 'left' ? 1 : -1;
  const name = side === 'left' ? 'Explorador' : 'Inspetor';
  const min = side === 'left' ? 176 : 244;
  const max = side === 'left' ? 330 : 440;
  const resize = (newSize: number) => onResize(Math.min(max, Math.max(min, newSize)));
  return <div className={`resize-handle resize-${side}`} role="separator" tabIndex={0}
    aria-orientation="vertical" aria-label={`Redimensionar ${name}`}
    aria-valuenow={size} aria-valuemin={min} aria-valuemax={max}
    onPointerDown={(event) => {
      event.currentTarget.setPointerCapture(event.pointerId);
      pointer.current = { x: event.clientX, size };
    }}
    onPointerMove={(event) => { if (pointer.current) resize(pointer.current.size + (event.clientX - pointer.current.x) * sign); }}
    onPointerUp={() => { pointer.current = null; }}
    onLostPointerCapture={() => { pointer.current = null; }}
    onKeyDown={(event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      resize(size + (event.key === 'ArrowLeft' ? -12 : 12) * sign);
    }} />;
}
