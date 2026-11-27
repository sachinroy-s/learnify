import { v2 as cloudinary } from 'cloudinary';
import { env } from './env.js';

if (env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

export function isCloudinaryConfigured() {
  return Boolean(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET);
}

/**
 * Generate a signed direct-upload payload for the client.
 */
export function generateUploadSignature({ folder, resourceType = 'image', type = 'upload' }) {
  const timestamp = Math.round(Date.now() / 1000);
  const paramsToSign = { timestamp, folder, type };
  const signature = cloudinary.utils.api_sign_request(paramsToSign, env.CLOUDINARY_API_SECRET);

  return {
    signature,
    timestamp,
    cloudName: env.CLOUDINARY_CLOUD_NAME,
    apiKey: env.CLOUDINARY_API_KEY,
    folder,
    resourceType,
    type,
  };
}

/**
 * Generate a short-lived signed URL for authenticated paid videos or resources.
 */
export function getSignedDeliveryUrl({ publicId, resourceType = 'video', expiresInSeconds = 3600 }) {
  if (!isCloudinaryConfigured() || !publicId) return null;
  const expiresAt = Math.floor(Date.now() / 1000) + expiresInSeconds;
  return cloudinary.url(publicId, {
    resource_type: resourceType,
    type: 'authenticated',
    sign_url: true,
    expires_at: expiresAt,
  });
}

export async function destroyAsset(publicId, resourceType = 'image') {
  if (!isCloudinaryConfigured() || !publicId) return null;
  return cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
}
