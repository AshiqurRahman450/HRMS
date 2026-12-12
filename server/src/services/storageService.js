import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import { fileURLToPath } from 'url';
import { env } from '../config/env.js';
import { AppError } from '../utils/helpers.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const UPLOADS_ROOT = path.resolve(__dirname, '../../uploads');

if (env.STORAGE_PROVIDER === 'cloudinary' && env.CLOUDINARY_CLOUD_NAME) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
  });
}

const ALLOWED_RESUME_MIMES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

const ALLOWED_DOC_MIMES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

const ALLOWED_IMAGE_MIMES = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
const ALLOWED_PDF_MIMES = ['application/pdf'];
const ALLOWED_AUDIO_MIMES = [
  'audio/webm',
  'video/webm',
  'audio/ogg',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/mp4',
  'audio/m4a',
  'audio/x-m4a',
  'audio/aac',
  'audio/flac',
];
const ALLOWED_AUDIO_EXTS = ['.webm', '.ogg', '.mp3', '.wav', '.m4a', '.mp4', '.aac', '.flac', '.opus'];

function makeDiskStorage(subFolder) {
  const dest = path.join(UPLOADS_ROOT, subFolder);
  fs.mkdirSync(dest, { recursive: true });
  return multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, dest),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const base = path
        .basename(file.originalname, ext)
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .slice(0, 40);
      cb(null, `${Date.now()}_${Math.random().toString(36).slice(2, 8)}_${base}${ext}`);
    },
  });
}

function makeFileFilter(allowedMimes, label) {
  return (_req, file, cb) => {
    if (allowedMimes.includes(file.mimetype)) {
      return cb(null, true);
    }
    return cb(new AppError(`Invalid file type for ${label}. Allowed: PDF, DOC/DOCX, or standard image formats.`, 400));
  };
}

export const uploadResume = multer({
  storage: makeDiskStorage('resumes'),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: makeFileFilter(ALLOWED_RESUME_MIMES, 'resume (PDF/DOC/DOCX max 5MB)'),
});

export const uploadOnboardingDoc = multer({
  storage: makeDiskStorage('onboarding'),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: makeFileFilter(ALLOWED_DOC_MIMES, 'onboarding document (PDF/JPG/PNG/DOC max 8MB)'),
});

export const uploadBrandingLogo = multer({
  storage: makeDiskStorage('branding'),
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: makeFileFilter(ALLOWED_IMAGE_MIMES, 'company logo (PNG/JPG/WEBP max 3MB)'),
});

export const uploadMagazineCover = multer({
  storage: makeDiskStorage('magazine'),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: makeFileFilter(ALLOWED_IMAGE_MIMES, 'magazine cover image (PNG/JPG/WEBP max 5MB)'),
});

export const uploadAgencyTerms = multer({
  storage: makeDiskStorage('agencies'),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_PDF_MIMES.includes(file.mimetype)) return cb(null, true);
    return cb(new AppError('Invalid file type for Terms & Conditions. Please upload a PDF file (max 10MB).', 400));
  },
});

export const uploadIdeaVoice = multer({
  storage: makeDiskStorage('ideas'),
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const baseMime = String(file.mimetype || '').split(';')[0].trim().toLowerCase();
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (baseMime.startsWith('audio/') || ALLOWED_AUDIO_MIMES.includes(baseMime) || ALLOWED_AUDIO_EXTS.includes(ext)) {
      return cb(null, true);
    }
    return cb(
      new AppError(
        'Invalid voice note format. Please record audio or upload an MP3, WAV, M4A, OGG, or WEBM file (max 15MB).',
        400
      )
    );
  },
});

export async function finalizeUploadedFile(file, subFolder) {
  if (!file) return null;
  if (env.STORAGE_PROVIDER === 'cloudinary' && env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY) {
    const result = await cloudinary.uploader.upload(file.path, {
      folder: `alpha-elevators-hrms/${subFolder}`,
      resource_type: 'auto',
    });
    try {
      fs.unlinkSync(file.path);
    } catch {
      // ignore cleanup error
    }
    return {
      url: result.secure_url,
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      storageProvider: 'cloudinary',
      publicId: result.public_id,
    };
  }
  return {
    url: `/uploads/${subFolder}/${file.filename}`,
    filePath: file.path,
    originalName: file.originalname,
    mimeType: file.mimetype,
    size: file.size,
    storageProvider: 'local',
    publicId: '',
  };
}
