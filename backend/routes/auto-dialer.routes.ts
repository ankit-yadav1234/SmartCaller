import { Router } from 'express';
import multer from 'multer';
import { uploadCSV, dialerWebhook, getStatus } from '../controllers/auto-dialer.controller';

const router = Router();

// Store file in memory to pipe directly to csv parser
const upload = multer({ storage: multer.memoryStorage() });

// Upload Endpoint
router.post('/upload', upload.single('file'), uploadCSV);

// Twilio Webhook (receives status updates)
router.post('/webhook', dialerWebhook);

// Monitor Queue status
router.get('/queue-status', getStatus);

export default router;
