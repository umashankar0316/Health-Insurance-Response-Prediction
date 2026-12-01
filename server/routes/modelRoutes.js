import { Router } from 'express';
import { getModel } from '../controllers/modelController.js';

const router = Router();
router.get('/', getModel);

export default router;
