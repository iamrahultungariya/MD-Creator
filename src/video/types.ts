export interface SpringConfig {
  stiffness: number;
  damping: number;
  mass: number;
}

export interface SceneConfig {
  id: string;
  name: string;
  durationFrames: number;
  startFrame: number;
}

export interface ActiveScene {
  sceneIndex: number;
  localFrame: number;
  progress: number;
  config: SceneConfig;
}

export interface SceneComponentProps {
  frame: number;
  localFrame: number;
  fps: number;
  isShorts?: boolean;
}
