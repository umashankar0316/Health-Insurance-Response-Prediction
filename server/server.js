import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import connectDB from './config/db.js';
import predictRoutes from './routes/predictRoutes.js';
import customerRoutes from './routes/customerRoutes.js';
import modelRoutes from './routes/modelRoutes.js';
import { loadModel } from './services/predictor.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json());

app.get('/', (req, res) => res.json({ message: 'Insurance Response Prediction API is running' }));

app.use('/api/predict', predictRoutes);     // predict one customer + history
app.use('/api/customers', customerRoutes);  // call list ranked by predicted interest
app.use('/api/model', modelRoutes);         // metrics, importance, chart data

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

(async () => {
  try {
    loadModel(); // read the exported trees once at startup
    await connectDB();
    app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
  } catch (err) {
    console.error('Startup failed:', err.message);
    process.exit(1);
  }
})();
