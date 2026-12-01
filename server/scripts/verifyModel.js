// Proves the Node.js predictor gives the same probabilities as scikit-learn.
// Run:  npm run verify-model     (no database needed)
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { loadModel, buildFeatures, predictProba } from '../services/predictor.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const customers = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'model', 'test_customers.json'), 'utf-8'));

loadModel();

let maxDiff = 0;
for (const c of customers) {
  const { vector } = buildFeatures(c);           // raw form-style input -> features
  const diff = Math.abs(predictProba(vector) - c.probability); // c.probability = scikit-learn's answer
  if (diff > maxDiff) maxDiff = diff;
}
console.log(`Checked ${customers.length} customers`);
console.log(`Largest difference vs scikit-learn: ${maxDiff.toExponential(2)}`);
console.log(maxDiff < 1e-6 ? 'PASS: Node predictions match scikit-learn' : 'FAIL: predictions differ');
process.exit(maxDiff < 1e-6 ? 0 : 1);
