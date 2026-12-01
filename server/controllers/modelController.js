import { asyncHandler } from '../middleware/errorHandler.js';
import { getModelInfo } from '../services/predictor.js';

// GET /api/model -> everything the "Model Performance" and "Data Insights" pages need
export const getModel = asyncHandler(async (req, res) => {
  res.json(getModelInfo());
});
