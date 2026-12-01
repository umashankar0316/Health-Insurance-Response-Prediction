import Prediction from '../models/Prediction.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { buildFeatures, predictProba, getPriority } from '../services/predictor.js';
import { validatePrediction } from '../utils/validate.js';

// POST /api/predict  -> probability of interest for ONE customer
export const predict = asyncHandler(async (req, res) => {
  const errors = validatePrediction(req.body);
  if (errors.length) return res.status(400).json({ message: errors.join('. ') });

  const { vector, values } = buildFeatures(req.body);
  const probability = predictProba(vector);
  const priority = getPriority(probability);
  const interested = probability >= 0.5;

  await Prediction.create({ input: req.body, probability, priority: priority.label, interested });

  res.json({
    probabilityPct: Math.round(probability * 1000) / 10,
    interested,
    priority,
    engineered: { regionCount: values.Region_Count, regionCatCount: values.Region_Cat_Count },
  });
});

// GET /api/predict/history  -> last 10 predictions
export const getHistory = asyncHandler(async (req, res) => {
  const rows = await Prediction.find().sort({ createdAt: -1 }).limit(10).lean();
  res.json(
    rows.map((r) => ({
      id: r._id,
      time: r.createdAt,
      upperAge: r.input.upperAge,
      insuranceType: r.input.insuranceType,
      policyCategory: r.input.policyCategory,
      premium: r.input.premium,
      probabilityPct: Math.round(r.probability * 1000) / 10,
      priority: r.priority,
    }))
  );
});
