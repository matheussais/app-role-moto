import React from 'react';
import { Composition, Folder } from 'remotion';

import { CORTE_1, CORTE_2, CORTE_3, PRINCIPAL, RottaVideo, SCENES, seconds, type Cut } from './video';
import { FPS, H, W } from './theme';

const videos: [id: string, cut: Cut][] = [
  ['Rotta60', PRINCIPAL],
  ['Corte1NinguemFica', CORTE_1],
  ['Corte2WhatsappEstrada', CORTE_2],
  ['Corte3RoleViraPost', CORTE_3],
];

const DEFAULT_SECONDS: Record<number, number> = Object.fromEntries(PRINCIPAL.map(([n, s]) => [n, s]));

export function RemotionRoot() {
  return (
    <>
      <Folder name="Instagram">
        {videos.map(([id, cut]) => (
          <Composition key={id} id={id} component={RottaVideo} defaultProps={{ cut }} durationInFrames={seconds(cut) * FPS} fps={FPS} width={W} height={H} />
        ))}
      </Folder>
      {/* Cada cena sozinha, para ajustar no preview sem rodar o vídeo inteiro. */}
      <Folder name="Cenas">
        {Object.keys(SCENES).map((n) => (
          <Composition
            key={n}
            id={`Cena${n.padStart(2, '0')}`}
            component={RottaVideo}
            defaultProps={{ cut: [[Number(n), DEFAULT_SECONDS[Number(n)]]] as Cut }}
            durationInFrames={DEFAULT_SECONDS[Number(n)] * FPS}
            fps={FPS}
            width={W}
            height={H}
          />
        ))}
      </Folder>
    </>
  );
}
