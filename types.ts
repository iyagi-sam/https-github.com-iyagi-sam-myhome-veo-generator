export enum AspectRatio {
  LANDSCAPE = '16:9',
  PORTRAIT = '9:16',
}

export interface VideoGenerationConfig {
  prompt: string;
  aspectRatio: AspectRatio;
  imageBase64: string;
  mimeType: string;
}

export interface GeneratedVideo {
  uri: string;
}

// Augment window for AI Studio key selection
declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }
}
