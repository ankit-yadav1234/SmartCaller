import { Router } from 'express';
import {
  getCampaigns,
  getCampaignStats,
  getCampaignById,
  createCampaign,
  triggerCampaignAction,
} from './campaign.controller';

const router = Router();

router.get('/', getCampaigns);
router.get('/stats', getCampaignStats);
router.get('/:id', getCampaignById);
router.post('/', createCampaign);
router.post('/:id/action', triggerCampaignAction);

export default router;
