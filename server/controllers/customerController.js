import Customer from '../models/Customer.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const round1 = (n) => Math.round(n * 10) / 10;

// GET /api/customers/call-list?budget=20&page=1
// "If we can only call <budget>% of customers, who should we call and what do we gain?"
export const getCallList = asyncHandler(async (req, res) => {
  const budget = Math.min(Math.max(parseInt(req.query.budget) || 20, 5), 100);
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = 15;

  const total = await Customer.countDocuments();
  const called = Math.max(Math.floor((total * budget) / 100), 1);

  // overall numbers (all customers) and numbers for the top <called> customers
  const [[all], [top]] = await Promise.all([
    Customer.aggregate([{ $group: { _id: null, interested: { $sum: '$actual' } } }]),
    Customer.aggregate([
      { $sort: { probability: -1 } },
      { $limit: called },
      { $group: { _id: null, interested: { $sum: '$actual' } } },
    ]),
  ]);

  const totalInterested = all?.interested || 0;
  const reached = top?.interested || 0;
  const randomRatePct = totalInterested ? (totalInterested / total) * 100 : 0;

  // one page of the ranked list (never go beyond the budget)
  const skip = (page - 1) * limit;
  const rows = skip >= called
    ? []
    : await Customer.find().sort({ probability: -1 }).skip(skip).limit(Math.min(limit, called - skip)).lean();

  res.json({
    budget,
    totalCustomers: total,
    called,
    reachedInterested: reached,
    reachedPct: round1(totalInterested ? (reached / totalInterested) * 100 : 0),
    hitRatePct: round1((reached / called) * 100),
    randomHitRatePct: round1(randomRatePct),
    page,
    pages: Math.max(Math.ceil(called / limit), 1),
    data: rows.map((r, i) => ({
      rank: skip + i + 1,
      customerId: r.customerId,
      upperAge: r.upperAge,
      insuranceType: r.insuranceType,
      policyCategory: r.policyCategory,
      premium: Math.round(r.premium),
      probabilityPct: round1(r.probability * 100),
      actual: r.actual,
    })),
  });
});
