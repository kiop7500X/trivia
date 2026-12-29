import { useEffect, useRef } from 'react';
import type { FighterDef } from './fighterRoster';
import { drawFighter } from './fighterRenderer';

interface FighterAvatarProps {
  fighter: FighterDef;
  size?: number;
  facing?: 1 | -1;
  animated?: boolean;
  className?: string;
}

/**
 * Crisp faceless fighter portrait rendered via Canvas reusing the exact in-game character art
 * so every outfit, hairstyle, scarf, cape, and boxing glove matches 1:1 in select cards & previews!
 */
export function FighterAvatar({
  fighter,
  size = 96,
  facing = 1,
  animated = false,
  className = '',
}: FighterAvatarProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;

    let raf = 0;
    const start = performance.now();

    const render = (now: number) => {
      const t = (now - start) / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      // Subtle radial backdrop aura matching fighter theme
      const bg = ctx.createRadialGradient(size * 0.5, size * 0.55, size * 0.08, size * 0.5, size * 0.55, size * 0.48);
      bg.addColorStop(0, `${fighter.auraColor}55`);
      bg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);

      const scale = size / 175;
      ctx.save();
      ctx.translate(size * 0.5, size * 0.92);
      ctx.scale(scale, scale);
      drawFighter(ctx, fighter, {
        x: 0,
        y: 0,
        facing,
        pose: 'idle',
        poseTime: 0,
        animTime: animated ? t : 0.4,
        flashHit: 0,
        shieldActive: 0,
        healActive: 0,
      });
      ctx.restore();

      if (animated) raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => {
      if (raf) cancelAnimationFrame(raf);
    };
  }, [animated, facing, fighter, size]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className={className}
      aria-label={fighter.nameEn}
    />
  );
}
