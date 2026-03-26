import type { ImageConfig, ImageRequest } from './types';

const DEFAULT_BASE_URL = 'https://api.minimaxi.com/v1/image_generation';

export interface GenerateImageResult {
  imageUrl: string;
  taskId?: string;
}

export async function generateImage(
  config: ImageConfig,
  request: ImageRequest
): Promise<GenerateImageResult> {
  const url = `${config.baseUrl || DEFAULT_BASE_URL}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Image API Error: ${response.status} - ${error}`);
  }

  const data = await response.json();

  if (data.base_resp?.status_code !== 0) {
    throw new Error(`Image Error: ${data.base_resp?.status_msg || 'Unknown error'}`);
  }

  // For async API, return task_id
  if (data.task_id) {
    return {
      imageUrl: '', // Will be fetched later via task_id
      taskId: data.task_id,
    };
  }

  // For sync API with direct image URL
  if (data.data?.image_urls?.[0]) {
    return {
      imageUrl: data.data.image_urls[0],
      taskId: data.task_id,
    };
  }

  // For sync API with base64 image
  if (data.data?.images?.[0]) {
    const base64 = data.data.images[0];
    const imageUrl = `data:image/png;base64,${base64}`;
    return {
      imageUrl,
      taskId: data.task_id,
    };
  }

  throw new Error('No image data in response');
}

// Query image generation task status
export async function queryImageTask(
  config: ImageConfig,
  taskId: string
): Promise<GenerateImageResult> {
  const url = `${config.baseUrl || DEFAULT_BASE_URL}/query?task_id=${taskId}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${config.apiKey}`,
    },
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Query API Error: ${response.status} - ${error}`);
  }

  const data = await response.json();

  if (data.base_resp?.status_code !== 0) {
    throw new Error(`Query Error: ${data.base_resp?.status_msg || 'Unknown error'}`);
  }

  if (data.data?.image_urls?.[0]) {
    return {
      imageUrl: data.data.image_urls[0],
      taskId,
    };
  }

  if (data.data?.images?.[0]) {
    const base64 = data.data.images[0];
    const imageUrl = `data:image/png;base64,${base64}`;
    return {
      imageUrl,
      taskId,
    };
  }

  throw new Error('Image not ready yet');
}
