'use client';

import { useEffect, useRef } from 'react';

// The lines stay behind the hero copy and stop drawing outside the viewport.
export default function VoiceWaves() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let visible = false;
    let width = 0;
    let height = 0;

    const draw = (time: number) => {
      context.clearRect(0, 0, width, height);
      const phase = time / 3200;
      for (let line = 0; line < 3; line++) {
        context.beginPath();
        for (let x = 0; x <= width + 3; x += 3) {
          const t = x / width;
          const envelope = 0.6 + 0.4 * Math.cos(6 * t - phase);
          const y = Math.sin(t * (14 + line * 2) + phase + line * 1.8)
            + 0.35 * Math.sin(t * 27 - phase * 1.4);
          context.lineTo(x, height * (0.5 + 0.28 * envelope * y));
        }
        context.lineWidth = 1.15;
        context.strokeStyle = ['#ea672d55', '#ea672d33', '#ea672d22'][line];
        context.stroke();
      }
      if (visible && !reduced.matches) frame = requestAnimationFrame(draw);
    };

    function refresh() {
      cancelAnimationFrame(frame);
      if (visible && width > 0) draw(reduced.matches ? 0 : performance.now());
    }

    const resize = new ResizeObserver(() => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * scale;
      canvas.height = height * scale;
      context.setTransform(scale, 0, 0, scale, 0, 0);
      refresh();
    });
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      refresh();
    });
    resize.observe(canvas);
    visibility.observe(canvas);
    reduced.addEventListener('change', refresh);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      visibility.disconnect();
      reduced.removeEventListener('change', refresh);
    };
  }, []);

  return <canvas aria-hidden="true" ref={ref} />;
}
