import express, { Router } from 'express';
import { verifyJWT } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import * as mediaController from './media.controller.js';

const router = Router();

router.post(
  '/upload-signature',
  verifyJWT,
  validate(mediaController.uploadSignatureSchema),
  mediaController.getUploadSignature
);
router.post(
  '/local-upload',
  verifyJWT,
  express.json({ limit: '6mb' }),
  mediaController.localUpload
);
router.delete('/asset', verifyJWT, mediaController.deleteMediaAsset);

export default router;
