export interface RoseSceneCallbacks {
  onReady: (opts: { reducedMotion: boolean; autoStarted: boolean; showFinal: boolean; showProposal: boolean; orbitUnlocked: boolean }) => void;
  onShowProposal: () => void;
  onShowFinal: () => void;
  onUnlockOrbit: () => void;
  onWebGLFail: () => void;
}

export interface RoseSceneController {
  start: () => Promise<void>;
  replay: () => void;
  accept: () => void;
  setMuted: (muted: boolean) => void;
  dispose: () => void;
}

export function mountRoseScene(
  canvas: HTMLCanvasElement,
  callbacks: RoseSceneCallbacks
): RoseSceneController;
