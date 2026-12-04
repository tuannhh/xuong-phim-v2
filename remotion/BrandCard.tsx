import React from 'react';
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { MisaLogo } from './kit/MisaLogo';
import { useFonts } from './kit/fonts';

// Thẻ thương hiệu (mặc định logo MISA, hoặc logo riêng người dùng tải lên) ghép vào đầu / cuối phim dựng bằng LumReels hoặc lemo-opuscar (Xưởng phim v2).
// AI của hai động cơ đó không vẽ logo MISA → thẻ này do Xưởng phim dựng: logo bản đầy đủ có khẩu hiệu, nền trắng, giữ nguyên màu.
export type BrandCardProps = {
  kind: 'intro' | 'outro';
  name: string; // tên series
  title?: string; // intro: tên tập
  cta?: string; // outro: lời kêu gọi
  channel?: string;
  logo?: string; // logo riêng của người dùng (file trong public của bundle) — không có thì dùng logo MISA
  logoSig?: string;
  bg: string; fg: string; accent: string; muted: string;
  width: number; height: number; fps: number; frames: number;
};

export const BrandCard: React.FC<BrandCardProps> = ({ kind, name, title, cta, channel, logo, bg, fg, accent, muted }) => {
  useFonts();
  const f = useCurrentFrame();
  const { fps, width: W, height: H, durationInFrames: D } = useVideoConfig();
  const u = Math.min(W, H) / 1080;
  const pop = spring({ frame: f, fps, config: { damping: 14, mass: 0.7 } });
  const rise = (d: number) => spring({ frame: f - d, fps, config: { damping: 16 } });
  const fadeOut = interpolate(f, [D - 8, D], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const line = (txt: string | undefined, d: number, style: React.CSSProperties) => txt ? (
    <div style={{ opacity: rise(d), transform: `translateY(${(1 - rise(d)) * 30 * u}px)`, ...style }}>{txt}</div>
  ) : null;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(120% 90% at 50% 40%, ${bg} 0%, ${bg} 55%, #000 160%)`, alignItems: 'center', justifyContent: 'center', opacity: kind === 'intro' ? fadeOut : 1 }}>
      <div style={{ textAlign: 'center', padding: `0 ${90 * u}px`, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 34 * u }}>
        <div style={{ background: '#fff', borderRadius: 30 * u, padding: `${26 * u}px ${42 * u}px`, transform: `scale(${0.85 + 0.15 * pop})`, opacity: pop, boxShadow: '0 12px 40px rgba(0,0,0,.25)' }}>
          {logo
            ? <Img src={staticFile(logo)} style={{ display: 'block', maxWidth: (kind === 'outro' ? 520 : 420) * u, maxHeight: (kind === 'outro' ? 300 : 240) * u, objectFit: 'contain' }} />
            : <MisaLogo width={(kind === 'outro' ? 420 : 340) * u} />}
        </div>
        {line(name, 6, { fontFamily: 'Barlow', fontWeight: 800, fontSize: 64 * u, lineHeight: 1.1, color: fg })}
        {kind === 'intro' ? line(title, 12, { fontFamily: 'Google Sans', fontWeight: 500, fontSize: 44 * u, lineHeight: 1.25, color: muted }) : null}
        {kind === 'outro' ? line(cta, 12, { fontFamily: 'Google Sans', fontWeight: 600, fontSize: 46 * u, lineHeight: 1.3, color: fg, maxWidth: 900 * u }) : null}
        {kind === 'outro' && channel ? line(channel, 18, { fontFamily: 'Barlow', fontWeight: 800, fontSize: 42 * u, color: bg, background: accent, borderRadius: 999, padding: `${16 * u}px ${40 * u}px` }) : null}
      </div>
    </AbsoluteFill>
  );
};
