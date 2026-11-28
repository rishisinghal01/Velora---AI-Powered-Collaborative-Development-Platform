import { Router } from 'express';
import crypto from 'crypto';
import multer from 'multer';
import path from 'path';
import * as projectController from '../controllers/project.controller.js';
import { body } from 'express-validator';
import * as authMiddleware from '../middleware/auth.middleware.js';

const router = Router();

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp'
]);

const ALLOWED_IMAGE_EXTENSIONS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.gif',
  '.webp'
]);

export const imageUploadFileFilter = (req, file, cb) => {
  const ext = path.extname(file?.originalname || '').toLowerCase();
  const mime = (file?.mimetype || '').toLowerCase();

  if (ALLOWED_IMAGE_MIME_TYPES.has(mime) && ALLOWED_IMAGE_EXTENSIONS.has(ext)) {
    return cb(null, true);
  }
  const err = new Error('Only JPEG, PNG, GIF, and WEBP image uploads are allowed');
  err.statusCode = 400;
  return cb(err);
};

const storage = multer.diskStorage({
  destination: 'uploads/',
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    cb(null, `${crypto.randomUUID()}${ext}`);
  }
});

const upload = multer({
  storage,
  fileFilter: imageUploadFileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }
});

router.post(
  "/create",
  authMiddleware.authUser,
  body('name').isString().withMessage("Name is required"),
  projectController.createProject
);

router.get('/all',
  authMiddleware.authUser,
  projectController.getAllProject
);

router.put('/add-user',
  authMiddleware.authUser,
  body('projectId').isString().withMessage('Project ID is required'),
  body('users').isArray({ min: 1 }).withMessage('Users must be an array of strings').bail()
    .custom((users) => users.every(user => typeof user === 'string')).withMessage('Each user must be a string'),
  projectController.addUserToProject
);

router.put('/update-file-tree',
  authMiddleware.authUser,
  body('projectId').isString().withMessage('Project ID is required'),
  body('fileTree').isObject().withMessage('File tree is required'),
  projectController.updateFileTree
);

router.put('/remove-user',
  authMiddleware.authUser,
  body('projectId').isString().withMessage('Project ID is required'),
  body('userIdToRemove').isString().withMessage('User ID to remove is required'),
  projectController.removeUserFromProject
);

router.get("/get-project/:projectId", authMiddleware.authUser, projectController.getProjectByyId);

router.post('/execute',
  authMiddleware.authUser,
  body('language').isString().withMessage('Language is required'),
  body('code').isString().withMessage('Code is required'),
  projectController.executeCode
);

router.delete('/delete/:projectId',
  authMiddleware.authUser,
  projectController.deleteProject
);

router.post('/upload-chat-image',
  authMiddleware.authUser,
  (req, res, next) => {
    upload.single('image')(req, res, (err) => {
      if (err) {
        return res.status(err.statusCode || 400).json({ error: err.message });
      }
      return next();
    });
  },
  (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: "No image uploaded" });
    }
    return res.status(200).json({ imageUrl: "/uploads/" + req.file.filename });
  }
);

router.post('/ai-fix',
  authMiddleware.authUser,
  body('prompt').isString().withMessage('Prompt is required'),
  projectController.getAiFix
);

router.post('/ai-scan',
  authMiddleware.authUser,
  body('code').isString().withMessage('Code is required'),
  projectController.getAiScan
);

router.post('/auto-doc',
  authMiddleware.authUser,
  body('fileTree').isObject().withMessage('fileTree is required'),
  projectController.getAutoDoc
);

router.post('/deploy',
  authMiddleware.authUser,
  body('fileTree').isObject().withMessage('fileTree is required'),
  projectController.deployToIPFS
);

export default router;
