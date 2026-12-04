import React from 'react';
import { Composition } from 'remotion';
import { BrandCard, type BrandCardProps } from './BrandCard';
import { CharacterSheet } from './CharacterSheet';
import { Episode } from './Episode';
import sample from './sample.json';
import type { TimedEpisode } from './types';

// Episode: props = build/timed.json của một tập (tools/render.mjs truyền vào). sample.json chỉ để mở Studio không cần tập.
export const Root: React.FC = () => (
  <>
    <Composition
      id="Episode"
      component={Episode as any}
      durationInFrames={300}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={sample as unknown as TimedEpisode}
      calculateMetadata={({ props }: { props: TimedEpisode }) => ({ durationInFrames: props.durationInFrames, fps: props.fps, width: props.width, height: props.height })}
    />
    <Composition id="CharacterSheet" component={CharacterSheet} durationInFrames={90} fps={30} width={3150} height={1060} defaultProps={{}} />
    <Composition
      id="BrandCard"
      component={BrandCard as any}
      durationInFrames={75}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{ kind: 'outro', name: 'Series mẫu', cta: 'Chia sẻ cho người thân cùng cảnh giác', bg: '#141A2E', fg: '#F7F8FB', accent: '#F4D81C', muted: '#A9B1C6', width: 1080, height: 1920, fps: 30, frames: 75 } as BrandCardProps}
      calculateMetadata={({ props }: { props: BrandCardProps }) => ({ durationInFrames: props.frames, fps: props.fps, width: props.width, height: props.height })}
    />
  </>
);
