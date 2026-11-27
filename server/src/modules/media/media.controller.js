import { z } from 'zod';
import {
  destroyAsset,
  generateUploadSignature,
  isCloudinaryConfigured,
} from '../../config/cloudinary.js';
import { AppError } from '../../middleware/error.middleware.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/apiResponse.js';

export const uploadSignatureSchema = {
  body: z.object({
    assetType: z.enum(['thumbnail', 'video', 'resource', 'avatar']),
  }),
};

const ASSET_CONFIG = {
  thumbnail: { folder: 'learnify/thumbnails', resourceType: 'image', type: 'upload' },
  avatar: { folder: 'learnify/avatars', resourceType: 'image', type: 'upload' },
  video: { folder: 'learnify/videos', resourceType: 'video', type: 'authenticated' },
  resource: { folder: 'learnify/resources', resourceType: 'raw', type: 'authenticated' },
};

export const getUploadSignature = asyncHandler(async (req, res) => {
  if (!isCloudinaryConfigured()) {
    throw new AppError('Cloudinary is not configured on the server', 503, 'MEDIA_NOT_CONFIGURED');
  }

  const config = ASSET_CONFIG[req.body.assetType];
  const payload = generateUploadSignature(config);

  return sendResponse(res, {
    message: 'Upload signature generated',
    data: payload,
  });
});

export const deleteMediaAsset = asyncHandler(async (req, res) => {
  const { publicId, resourceType = 'image' } = req.body;
  if (!publicId) {
    throw new AppError('publicId is required', 400, 'VALIDATION_ERROR');
  }
  await destroyAsset(publicId, resourceType);
  return sendResponse(res, { message: 'Asset deleted' });
});
