import mongoose from 'mongoose';

// Every prediction made from the Predict form is saved here (history table).
const predictionSchema = new mongoose.Schema(
  {
    input: { type: Object, required: true },
    probability: { type: Number, required: true },
    priority: String,
    interested: Boolean,
  },
  { timestamps: true, versionKey: false }
);

export default mongoose.model('Prediction', predictionSchema);
