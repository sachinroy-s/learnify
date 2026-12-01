import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { z } from 'zod';
import {
  destroyAsset,
  generateUploadSignature,
  isCloudinaryConfigured,
} from '../../config/cloudinary.js';
import { env } from '../../config/env.js';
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

export const localUpload = asyncHandler(async (req, res) => {
  if (env.NODE_ENV !== 'development') {
    throw new AppError('Local upload is disabled in production; configure Cloudinary', 403, 'FORBIDDEN');
  }

  const { dataUrl, filename = 'image.png' } = req.body;
  if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
    throw new AppError('Invalid image payload', 400, 'VALIDATION_ERROR');
  }

  const match = dataUrl.match(/^data:image\/([a-zA-Z0-9+]+);base64,(.+)$/);
  if (!match) {
    throw new AppError('Unsupported image format', 400, 'VALIDATION_ERROR');
  }

  const ext = match[1].replace('jpeg', 'jpg').replace('+xml', '');
  const buffer = Buffer.from(match[2], 'base64');
  const safeName = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${path
    .basename(filename, path.extname(filename))
    .replace(/[^a-zA-Z0-9_-]/g, '')}.${ext}`;

  const uploadDir = path.resolve('uploads');
  await fs.mkdir(uploadDir, { recursive: true });
  await fs.writeFile(path.join(uploadDir, safeName), buffer);

  const url = `${req.protocol}://${req.get('host')}/uploads/${safeName}`;
  return sendResponse(res, {
    statusCode: 201,
    message: 'Image uploaded locally (development mode)',
    data: { url, publicId: `local/${safeName}` },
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
