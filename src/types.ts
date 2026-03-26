// MiniMax Image Generation API Types

export interface ImageConfig {
  apiKey: string;
  baseUrl: string;
}

export interface ImageRequest {
  model: string;
  prompt: string;
  aspect_ratio?: '1:1' | '16:9' | '4:3' | '3:2' | '2:3' | '3:4' | '9:16' | '21:9';
  resolution?: '720P' | '1080P' | '2K';
  n?: number; // 1-9, number of images to generate
  width?: number; // 512-2048, must be divisible by 8
  height?: number; // 512-2048, must be divisible by 8
}

export interface ImageResponse {
  task_id?: string;
  data?: {
    status?: number;
    image_urls?: string[];
    images?: string[]; // base64 encoded
  };
  base_resp?: {
    status_code: number;
    status_msg?: string;
  };
}

// Model options
export const MODEL_OPTIONS = {
  'image-01': 'Image-01 (Latest)',
  'image-01-hd': 'Image-01-HD (High Quality)',
} as const;

export type ModelOption = keyof typeof MODEL_OPTIONS;

// Aspect ratio options
export const ASPECT_RATIO_OPTIONS = [
  { value: '16:9', label: '16:9 (Landscape)' },
  { value: '4:3', label: '4:3 (Standard)' },
  { value: '3:2', label: '3:2 (Photo)' },
  { value: '2:3', label: '2:3 (Portrait)' },
  { value: '3:4', label: '3:4 (Portrait)' },
  { value: '9:16', label: '9:16 (Vertical)' },
  { value: '21:9', label: '21:9 (Ultrawide)' },
] as const;

export type AspectRatio = typeof ASPECT_RATIO_OPTIONS[number]['value'];
