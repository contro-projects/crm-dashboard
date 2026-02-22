import express from 'express';
import multer from 'multer';
import path from 'path';
import { protectRoute, projectOwnerRoute } from '../middleware/auth-middleware.js';
import {
    uploadDataset,
    applySuggestions,
    categorizeDataset,
    getDatasets,
    aiMapFields  // ← ADD THIS IMPORT
} from '../controllers/upload-controller.js';

const router = express.Router({ mergeParams: true });

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage,
    fileFilter: (req, file, cb) => {
        if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
            cb(null, true);
        } else {
            cb(new Error('Only CSV files are allowed'));
        }
    },
    limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Existing routes
router.post('/', protectRoute, projectOwnerRoute, upload.single('file'), uploadDataset);
router.post('/:datasetId/apply', protectRoute, projectOwnerRoute, applySuggestions);
router.post('/:datasetId/categorize', protectRoute, projectOwnerRoute, categorizeDataset);
router.get('/datasets', protectRoute, projectOwnerRoute, getDatasets);

// ⭐ NEW ROUTE - ADD THIS LINE ⭐
router.post('/ai-map-fields', protectRoute, projectOwnerRoute, aiMapFields);

export default router;