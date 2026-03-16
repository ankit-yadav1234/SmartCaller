import { Router } from 'express';
import { getOverview, getDailyStats } from '../controllers/analytics.controller';

const router = Router();

router.get('/overview', getOverview);
router.get('/daily', getDailyStats);

export default router;
