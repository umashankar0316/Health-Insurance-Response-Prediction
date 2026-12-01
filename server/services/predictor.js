// Runs the trained Gradient Boosting model inside Node.js (no Python needed at run time).
//
// How it works (simple version):
//   - The model is a list of ~136 small decision trees.
//   - Each tree asks yes/no questions ("is premium <= 14000?") until it reaches a leaf with a score.
//   - Add the scores of all trees to the starting score ("baseline"), then squash with the
//     sigmoid function  ->  probability between 0 and 1.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MODEL_DIR = path.join(__dirname, '..', 'model');

let model = null;
let lookups = null;
let info = null;

const readJson = (file) => JSON.parse(fs.readFileSync(path.join(MODEL_DIR, file), 'utf-8'));

export const loadModel = () => {
  model = readJson('model.json');
  lookups = readJson('lookups.json');
  info = readJson('model_info.json');
  console.log(`Model loaded: ${model.trees.length} trees, ${model.features.length} features`);
};

export const getModelInfo = () => info;

const sigmoid = (x) => 1 / (1 + Math.exp(-x));

// Turn the form input into the 13 numbers the model was trained on (same rules as the notebook).
export const buildFeatures = (input) => {
  const regionKey = String(input.regionCode);
  const regionCatKey = `${input.regionCode}|${input.policyCategory}`;

  const values = {
    City_Code: input.cityCode,
    Accomodation_Type: input.accommodation === 'Owned' ? 1 : 0,
    Reco_Insurance_Type: input.insuranceType === 'Joint' ? 1 : 0,
    Upper_Age: input.upperAge,
    Lower_Age: input.lowerAge,
    Is_Spouse: input.isSpouse === 'Yes' ? 1 : 0,
    'Health Indicator': input.healthIndicator,            // 0 = unknown
    Holding_Policy_Duration: input.policyDuration,        // 0 = no policy, 15 = 14+ years
    Holding_Policy_Type: input.policyType,                // 0 = no policy
    Reco_Policy_Cat: input.policyCategory,
    Reco_Policy_Premium: Math.min(input.premium, model.premiumCap), // cap outliers like the notebook
    Region_Count: lookups.regionCount[regionKey] ?? 1,    // unseen region -> 1
    Region_Cat_Count: lookups.regionCatCount[regionCatKey] ?? 1,
  };

  // same column order as training
  return { vector: model.features.map((name) => values[name]), values };
};

const predictTree = (tree, x) => {
  let node = 0;
  while (!tree.isLeaf[node]) {
    const v = x[tree.feature[node]];
    if (Number.isNaN(v)) node = tree.missingLeft[node] ? tree.left[node] : tree.right[node];
    else node = v <= tree.threshold[node] ? tree.left[node] : tree.right[node];
  }
  return tree.value[node];
};

export const predictProba = (vector) => {
  let score = model.baseline;
  for (const tree of model.trees) score += predictTree(tree, vector);
  return sigmoid(score);
};

// Where does this probability fall among the 10,177 test customers? (call-priority)
export const getPriority = (probability) => {
  const t = info.thresholds;
  if (probability >= t.top10) return { label: 'Top 10%', advice: 'Call first - very high priority' };
  if (probability >= t.top20) return { label: 'Top 20%', advice: 'High priority' };
  if (probability >= t.top30) return { label: 'Top 30%', advice: 'Medium priority' };
  if (probability >= t.top50) return { label: 'Top 50%', advice: 'Low priority - call only if budget allows' };
  return { label: 'Bottom 50%', advice: 'Do not prioritise' };
};
