import express from 'express';
import multer from 'multer';
import { requireAuth } from '../middleware/auth.js';
import { cloudinary } from '../services/cloudinary.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024 } });

router.use(requireAuth);

router.post('/image', upload.single('file'), async (req, res) => {
  try {
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: 'chat/images', resource_type: 'image' },
        (error, uploadResult) => {
          if (error) return reject(error);
          resolve(uploadResult);
        }
      );
      stream.end(req.file.buffer);
    });
    return res.json({
      kind: 'image',
      url: result.secure_url,
      publicId: result.public_id,
      bytes: result.bytes,
      width: result.width,
      height: result.height,
    });
  } catch (e) {
    res.status(400).json({ error: 'upload_failed' });
  }
});

router.post('/audio', upload.single('file'), async (req, res) => {
  try {
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: 'chat/audio', resource_type: 'video' },
        (error, uploadResult) => {
          if (error) return reject(error);
          resolve(uploadResult);
        }
      );
      stream.end(req.file.buffer);
    });
    return res.json({
      kind: 'audio',
      url: result.secure_url,
      publicId: result.public_id,
      bytes: result.bytes,
      duration: result.duration,
    });
  } catch (e) {
    res.status(400).json({ error: 'upload_failed' });
  }
});

export default router;
