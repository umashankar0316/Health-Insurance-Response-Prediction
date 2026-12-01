# 🏥 Health Insurance Response Prediction (MERN + Machine Learning)

A full-stack web app built on my Practical Machine Learning project. It predicts whether a customer is interested in a health-insurance offer, and ranks customers so the company knows **who to call first** when it cannot call everyone.

**Stack:** MongoDB · Express · React (Vite) · Node.js · Recharts · Mongoose.
**ML:** Python + scikit-learn for training only. The trained model runs **inside Node.js** (no Python needed at run time).

## Screenshots
<!-- add 2-3 screenshots in a /screenshots folder, then: ![Predict](screenshots/predict.png) -->

## Features
| Page | What it does |
|------|--------------|
| Predict | Form for one customer. Returns an interest score, a call priority (Top 10% / 20% / 30% / 50%) and saves the prediction to MongoDB |
| Call List | Choose a contact budget (call top 10-50%). Shows the ranked customers and how many interested customers that budget reaches vs calling randomly |
| Model Performance | Comparison of 4 models, ROC curve, confusion matrix, feature importance, business value table |
| Data Insights | Class balance and interest rate by policy category, age group and region features |

## How it works
```
Python notebook / train_export.py  -->  trained model exported as JSON (136 decision trees)
                                                  |
React form --axios--> Express API --> predictor.js walks the trees --> score --> MongoDB (history)
```
1. **Training (Python, once):** same pipeline as my notebook (cleaning, 2 region-count features, 80/20 split, 4 models, Gradient Boosting selected).
2. **Export:** the 136 trees, the preprocessing settings and the region lookup tables are saved to `server/model/*.json`.
3. **Serving (Node.js):** `services/predictor.js` rebuilds the 13 features from the form, passes them through every tree, adds the leaf scores and applies the sigmoid function.
4. **Verified:** `npm run verify-model` checks the Node predictor against scikit-learn on all 10,177 test customers (largest difference about 3e-12).

## Results (test set, 10,177 customers)
| Model | ROC-AUC |
|-------|---------|
| Logistic Regression | 0.769 |
| Decision Tree | 0.785 |
| Random Forest | 0.796 |
| **Gradient Boosting** | **0.804** |

Business value: calling only the **top 20%** of customers by score reaches about **44%** of all interested customers, with a hit rate of about 53% (about 2.2x better than calling at random, where 24% are interested).

## Folder structure
```
Health-Insurance-Response-MERN/
├── ml/
│   ├── train_export.py          # trains the models and exports everything the app needs
│   └── requirements.txt
├── server/
│   ├── server.js                # app entry
│   ├── config/db.js
│   ├── models/                  # Customer, Prediction (Mongoose)
│   ├── routes/ + controllers/   # predict, customers (call list), model info
│   ├── services/predictor.js    # runs the trained trees in Node
│   ├── utils/validate.js        # input checks (ranges + data rules)
│   ├── scripts/seed.js          # loads test customers into MongoDB
│   ├── scripts/verifyModel.js   # Node vs scikit-learn check
│   └── model/                   # exported model, lookups, metrics, test customers
├── client/src/
│   ├── api.js, hooks/useFetch.js
│   ├── components/              # Navbar, KpiCard, ChartCard, Status
│   └── pages/                   # Predict, CallList, ModelPerformance, Insights
└── notebooks/PML_Health_Insurance_Response.ipynb
```

## Run locally
**Needs:** Node 18+ and MongoDB (local) or a free MongoDB Atlas URI. The trained model is already included, so no Python is needed.

```bash
# 1. Backend
cd server
npm install
copy .env.example .env          # Windows  (Mac/Linux: cp .env.example .env)  - edit MONGO_URI if using Atlas
npm run verify-model            # optional: proves Node = scikit-learn
npm run seed                    # loads 10,177 customers into MongoDB (once)
npm run dev                     # API on http://localhost:5000

# 2. Frontend (new terminal)
cd client
npm install
npm run dev                     # app on http://localhost:5173
```
Atlas troubleshooting: if the connection times out, your network may block port 27017. Try another network or a mobile hotspot.

### Retrain the model (optional)
```bash
cd ml
pip install -r requirements.txt
# put train_Df64byy.csv in ml/data/
python train_export.py          # overwrites the files in server/model/
cd ../server && npm run verify-model && npm run seed
```
The export reads scikit-learn's internal tree arrays, so run `npm run verify-model` after retraining with a different scikit-learn version.

## API
| Endpoint | What it does |
|----------|--------------|
| `POST /api/predict` | Validates the form data, returns score, priority and saves it |
| `GET /api/predict/history` | Last 10 predictions |
| `GET /api/customers/call-list?budget=20&page=1` | Ranked customers + reach statistics (MongoDB aggregation) |
| `GET /api/model` | Metrics, ROC curve, importance and chart data |

## Analysis decisions (same as the notebook)
- Missing `Health Indicator` is its own value (**X0 = unknown**). Customers with no existing policy get 0 for the two policy columns, because the missing values are not random.
- `14+` years is stored as 15. Duplicate rows are removed. Premiums above the outlier limit (Q3 + 1.5 x IQR) are capped.
- `Region_Code` has thousands of values, so it is used through two count features: `Region_Count` and `Region_Cat_Count`.
- `class_weight='balanced'` helps the model notice the smaller "interested" group.
- Input rules from the data: an Individual policy has equal ages; a Joint policy has a younger second person; policy duration and type are both 0 or both above 0.

## Limitations
- **The strongest feature is a dataset feature.** `Region_Cat_Count` (how many customers share the same region and policy category in this dataset) matters far more than any customer attribute. It helps ranking on this dataset, but for a brand-new customer or an unseen region the app uses a count of 1, so those scores should be treated carefully.
- **The score is a ranking score, not a true probability.** Class weighting pushes scores up, so a score of 70 does not mean a 70% chance of buying.
- The target is *interest*, not an actual purchase.
- Region counts were calculated on the whole dataset (no target information is used, but test rows are included in the counts).
- Next steps: probability calibration, a model without the region count features for comparison, model monitoring, deployment (Vercel + Render + Atlas), and automated tests.

## Author
Uma Shankar
