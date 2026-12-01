import { Router } from 'express';
import { getCallList } from '../controllers/customerController.js';

const router = Router();
router.get('/call-list', getCallList);

export default router;
