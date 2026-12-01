import mongoose from 'mongoose';

// The 20% held-out customers, each with the model's predicted probability.
// Used by the "Call List" page.
const customerSchema = new mongoose.Schema(
  {
    customerId: { type: Number, unique: true },
    cityCode: Number,
    regionCode: Number,
    accommodation: String,
    insuranceType: String,
    upperAge: Number,
    lowerAge: Number,
    isSpouse: String,
    healthIndicator: Number,
    policyDuration: Number,
    policyType: Number,
    policyCategory: Number,
    premium: Number,
    probability: { type: Number, index: true },
    actual: Number, // 1 = really interested (known because this is test data)
  },
  { versionKey: false }
);

export default mongoose.model('Customer', customerSchema);
