import { useEffect, useRef } from 'react';

interface NeonOrbProps {
  state: 'idle' | 'listening' | 'speaking' | 'thinking';
  onClick?: () => void;
}

export function NeonOrb({ state, onClick }: NeonOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>(0);
  const timeRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const size = Math.min(canvas.clientWidth, canvas.clientHeight);
      canvas.width = size * dpr;
      canvas.height = size * dpr;
      ctx.scale(dpr, dpr);
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      timeRef.current += 0.016;
      const t = timeRef.current;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const cx = w / 2;
      const cy = h / 2;
      const baseRadius = Math.min(w, h) * 0.25;

      ctx.clearRect(0, 0, w, h);

      let pulse = 1;
      let ringCount = 3;
      let glowIntensity = 0.6;
      let hueShift = 0;

      if (state === 'listening') {
        pulse = 1 + Math.sin(t * 3) * 0.12;
        ringCount = 4;
        glowIntensity = 0.9;
        hueShift = Math.sin(t * 2) * 20;
      } else if (state === 'speaking') {
        pulse = 1 + Math.sin(t * 6) * 0.08;
        ringCount = 5;
        glowIntensity = 1.0;
        hueShift = t * 30;
      } else if (state === 'thinking') {
        pulse = 1 + Math.sin(t * 1.5) * 0.05;
        ringCount = 2;
        glowIntensity = 0.5;
      } else {
        pulse = 1 + Math.sin(t * 1.2) * 0.06;
      }

      // Draw outer rings
      for (let i = 0; i < ringCount; i++) {
        const ringOffset = i * 18;
        const ringRadius = baseRadius * pulse + ringOffset;
        const alpha = Math.max(0, glowIntensity - i * 0.15) * 0.3;
        const hue = (280 + hueShift + i * 15) % 360;

        ctx.beginPath();
        ctx.arc(cx, cy, ringRadius, 0, Math.PI * 2);
        ctx.strokeStyle = `hsla(${hue}, 80%, 60%, ${alpha})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Draw glow layers
      for (let i = 3; i >= 0; i--) {
        const glowRadius = baseRadius * pulse + i * 8;
        const hue = (280 + hueShift) % 360;
        const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, glowRadius);
        gradient.addColorStop(0, `hsla(${hue}, 90%, 55%, ${glowIntensity * 0.4})`);
        gradient.addColorStop(0.5, `hsla(${hue + 30}, 80%, 50%, ${glowIntensity * 0.15})`);
        gradient.addColorStop(1, `hsla(${hue + 60}, 70%, 45%, 0)`);

        ctx.beginPath();
        ctx.arc(cx, cy, glowRadius, 0, Math.PI * 2);
        ctx.fillStyle = gradient;
        ctx.fill();
      }

      // Core orb
      const coreGradient = ctx.createRadialGradient(
        cx - baseRadius * 0.2,
        cy - baseRadius * 0.2,
        0,
        cx,
        cy,
        baseRadius * pulse
      );
      const coreHue = (280 + hueShift) % 360;
      coreGradient.addColorStop(0, `hsla(${coreHue}, 100%, 75%, 1)`);
      coreGradient.addColorStop(0.4, `hsla(${coreHue + 20}, 90%, 60%, 0.95)`);
      coreGradient.addColorStop(0.8, `hsla(${coreHue + 40}, 80%, 50%, 0.7)`);
      coreGradient.addColorStop(1, `hsla(${coreHue + 60}, 70%, 40%, 0)`);

      ctx.beginPath();
      ctx.arc(cx, cy, baseRadius * pulse, 0, Math.PI * 2);
      ctx.fillStyle = coreGradient;
      ctx.fill();

      // Inner bright spot
      const spotGradient = ctx.createRadialGradient(
        cx - baseRadius * 0.15,
        cy - baseRadius * 0.15,
        0,
        cx,
        cy,
        baseRadius * 0.5
      );
      spotGradient.addColorStop(0, `hsla(${coreHue}, 100%, 90%, 0.8)`);
      spotGradient.addColorStop(1, `hsla(${coreHue}, 100%, 80%, 0)`);

      ctx.beginPath();
      ctx.arc(cx, cy, baseRadius * 0.5, 0, Math.PI * 2);
      ctx.fillStyle = spotGradient;
      ctx.fill();

      animationRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animationRef.current);
    };
  }, [state]);

  return (
    <canvas
      ref={canvasRef}
      onClick={onClick}
      className="w-64 h-64 md:w-80 md:h-80 cursor-pointer transition-transform duration-300 hover:scale-105"
      style={{ touchAction: 'manipulation' }}
    />
  );
}
