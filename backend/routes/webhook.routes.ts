import { Router } from 'express';
import { handleVideoSDKWebhook } from '../controllers/webhook.controller';

const router = Router();

router.post('/videosdk', handleVideoSDKWebhook);

export default router;
