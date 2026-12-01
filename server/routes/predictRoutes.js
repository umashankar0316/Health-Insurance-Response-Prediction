import { Router } from 'express';
import { predict, getHistory } from '../controllers/predictController.js';

const router = Router();
router.post('/', predict);
router.get('/history', getHistory);

export default router;
