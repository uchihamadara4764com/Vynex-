export interface CloudinaryUploadResult {
  secureUrl: string;
  resourceType: 'image' | 'video' | 'raw';
  durationSec?: number;
  bytes: number;
  publicId: string;
}

const CLOUD_NAME = (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined)?.trim() || '';
const UPLOAD_PRESET =
  (import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string | undefined)?.trim() || '';

export function isCloudinaryConfigured(): boolean {
  return (
    CLOUD_NAME.length > 0 &&
    UPLOAD_PRESET.length > 0 &&
    !CLOUD_NAME.includes('YOUR_CLOUDINARY') &&
    !UPLOAD_PRESET.includes('YOUR_UNSIGNED')
  );
}

export function getCloudinaryConfigStatus(): { cloudNameSet: boolean; presetSet: boolean } {
  return {
    cloudNameSet: CLOUD_NAME.length > 0 && !CLOUD_NAME.includes('YOUR_CLOUDINARY'),
    presetSet: UPLOAD_PRESET.length > 0 && !UPLOAD_PRESET.includes('YOUR_UNSIGNED'),
  };
}

export function uploadToCloudinary(
  file: File,
  onProgress?: (percent: number) => void
): Promise<CloudinaryUploadResult> {
  if (!isCloudinaryConfigured()) {
    return Promise.reject(
      new Error(
        'Cloudinary is not configured yet. Add VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET in your environment variables.'
      )
    );
  }

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(CLOUD_NAME)}/auto/upload`;
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', UPLOAD_PRESET);

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', endpoint, true);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        const pct = Math.min(99, Math.round((event.loaded / event.total) * 100));
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText) as {
            secure_url?: string;
            resource_type?: string;
            duration?: number;
            bytes?: number;
            public_id?: string;
          };
          if (!data.secure_url || !data.secure_url.startsWith('https://')) {
            reject(new Error('Cloudinary did not return a valid HTTPS URL.'));
            return;
          }
          onProgress?.(100);
          resolve({
            secureUrl: data.secure_url,
            resourceType:
              data.resource_type === 'video'
                ? 'video'
                : data.resource_type === 'image'
                  ? 'image'
                  : 'raw',
            durationSec:
              typeof data.duration === 'number' && Number.isFinite(data.duration)
                ? Math.max(1, Math.round(data.duration))
                : undefined,
            bytes: typeof data.bytes === 'number' ? data.bytes : file.size,
            publicId: data.public_id || '',
          });
        } catch {
          reject(new Error('Invalid response from Cloudinary upload endpoint.'));
        }
      } else {
        let message = `Cloudinary upload failed (${xhr.status})`;
        try {
          const parsed = JSON.parse(xhr.responseText) as { error?: { message?: string } };
          if (parsed.error?.message) message = parsed.error.message;
        } catch {
          // keep default message
        }
        reject(new Error(message));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error while uploading to Cloudinary. Check your connection.'));
    };

    xhr.send(formData);
  });
}
