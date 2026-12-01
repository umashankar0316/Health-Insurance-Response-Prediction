import { useState } from 'react';
import * as api from '../api.js';
import useFetch from '../hooks/useFetch.js';

const initial = {
  cityCode: 3, regionCode: 3213, accommodation: 'Rented', insuranceType: 'Individual',
  upperAge: 36, lowerAge: 36, isSpouse: 'No', healthIndicator: 1,
  hasPolicy: false, policyDuration: 3, policyType: 3, policyCategory: 22, premium: 11628,
};

const badgeClass = (label) => (label === 'Top 10%' || label === 'Top 20%' ? 'high' : label === 'Bottom 50%' ? 'low' : 'mid');

export default function Predict() {
  const [form, setForm] = useState(initial);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [refresh, setRefresh] = useState(0);

  const history = useFetch(api.getHistory, [refresh]);

  const set = (name) => (e) => setForm({ ...form, [name]: e.target.value });
  const isIndividual = form.insuranceType === 'Individual';

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload = {
        cityCode: Number(form.cityCode),
        regionCode: Number(form.regionCode),
        accommodation: form.accommodation,
        insuranceType: form.insuranceType,
        upperAge: Number(form.upperAge),
        lowerAge: isIndividual ? Number(form.upperAge) : Number(form.lowerAge),
        isSpouse: form.isSpouse,
        healthIndicator: Number(form.healthIndicator),
        policyDuration: form.hasPolicy ? Number(form.policyDuration) : 0,
        policyType: form.hasPolicy ? Number(form.policyType) : 0,
        policyCategory: Number(form.policyCategory),
        premium: Number(form.premium),
      };
      setResult(await api.predictCustomer(payload));
      setRefresh((n) => n + 1);
    } catch (err) {
      setResult(null);
      setError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <h2>Predict Customer Interest</h2>
      <p className="insight">Enter a customer's details. The model returns an interest score and tells you how high this customer should be on the call list.</p>

      <div className="two-col">
        <form className="card" onSubmit={submit}>
          <div className="form-grid">
            <label>City code (1-36)
              <input type="number" min="1" max="36" value={form.cityCode} onChange={set('cityCode')} required />
            </label>
            <label>Region code (0-6194)
              <input type="number" min="0" max="6194" value={form.regionCode} onChange={set('regionCode')} required />
              <span className="hint">Used to look up how common the region is</span>
            </label>
            <label>Accommodation
              <select value={form.accommodation} onChange={set('accommodation')}>
                <option>Rented</option><option>Owned</option>
              </select>
            </label>
            <label>Insurance type
              <select value={form.insuranceType} onChange={set('insuranceType')}>
                <option>Individual</option><option>Joint</option>
              </select>
            </label>
            <label>{isIndividual ? 'Age (18-75)' : 'Oldest person age (18-75)'}
              <input type="number" min="18" max="75" value={form.upperAge} onChange={set('upperAge')} required />
            </label>
            {!isIndividual && (
              <label>Youngest person age (16-75)
                <input type="number" min="16" max="75" value={form.lowerAge} onChange={set('lowerAge')} required />
              </label>
            )}
            <label>Is spouse covered?
              <select value={form.isSpouse} onChange={set('isSpouse')}>
                <option>No</option><option>Yes</option>
              </select>
            </label>
            <label>Health indicator
              <select value={form.healthIndicator} onChange={set('healthIndicator')}>
                <option value={0}>Unknown</option>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <option key={n} value={n}>X{n}</option>)}
              </select>
            </label>
            <label>Recommended policy category (1-22)
              <input type="number" min="1" max="22" value={form.policyCategory} onChange={set('policyCategory')} required />
            </label>
            <label>Recommended premium (€)
              <input type="number" min="1000" max="100000" value={form.premium} onChange={set('premium')} required />
            </label>
            <label>Existing insurance policy?
              <select value={form.hasPolicy ? 'yes' : 'no'} onChange={(e) => setForm({ ...form, hasPolicy: e.target.value === 'yes' })}>
                <option value="no">No</option><option value="yes">Yes</option>
              </select>
            </label>
            {form.hasPolicy && (
              <>
                <label>Years held (1-15, 15 = 14+)
                  <input type="number" min="1" max="15" value={form.policyDuration} onChange={set('policyDuration')} required />
                </label>
                <label>Existing policy type (1-4)
                  <select value={form.policyType} onChange={set('policyType')}>
                    {[1, 2, 3, 4].map((n) => <option key={n}>{n}</option>)}
                  </select>
                </label>
              </>
            )}
          </div>

          <p style={{ marginTop: 16 }}>
            <button type="submit" disabled={loading}>{loading ? 'Predicting...' : 'Predict'}</button>
          </p>
          {error && <div className="error-box">{error}</div>}
        </form>

        <div className="card">
          <h3>Result</h3>
          {!result && <p className="insight">Submit the form to see the prediction.</p>}
          {result && (
            <>
              <p className="kpi-label">Interest score</p>
              <p className="big-number">{result.probabilityPct}%</p>
              <p>
                <span className={`badge ${badgeClass(result.priority.label)}`}>{result.priority.label} of customers</span>
              </p>
              <p><strong>{result.priority.advice}</strong></p>
              <p className="insight">
                Prediction: {result.interested ? 'likely interested' : 'likely not interested'} (threshold 50%).
                "Top 20%" means this score is higher than 80% of the customers in the test data. The score is for ranking customers; it is not an exact chance of buying.
              </p>
              <p className="insight">
                Region features used: {result.engineered.regionCount} customers in region, {result.engineered.regionCatCount} with the same policy category.
              </p>
            </>
          )}
        </div>
      </div>

      <div className="card">
        <h3>Recent Predictions (saved in MongoDB)</h3>
        {history.data && history.data.length === 0 && <p className="insight">No predictions yet.</p>}
        {history.data && history.data.length > 0 && (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Time</th><th>Age</th><th>Type</th><th>Policy cat.</th><th>Premium</th><th>Score</th><th>Priority</th></tr>
              </thead>
              <tbody>
                {history.data.map((h) => (
                  <tr key={h.id}>
                    <td>{new Date(h.time).toLocaleString()}</td><td>{h.upperAge}</td><td>{h.insuranceType}</td>
                    <td>{h.policyCategory}</td><td>€{Number(h.premium).toLocaleString()}</td>
                    <td>{h.probabilityPct}%</td><td>{h.priority}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
