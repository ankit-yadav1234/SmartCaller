import { Router } from 'express';
import { getTelephonySettings, updateTelephonySettings } from '../controllers/settings.controller';
import { requireAuth } from '../utils/auth.middleware';

const router = Router();

router.use(requireAuth);

router.get('/telephony', getTelephonySettings);
router.patch('/telephony', updateTelephonySettings);

export default router;
