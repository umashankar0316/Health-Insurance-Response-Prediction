import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer,
} from 'recharts';
import * as api from '../api.js';
import useFetch from '../hooks/useFetch.js';
import ChartCard from '../components/ChartCard.jsx';
import KpiCard from '../components/KpiCard.jsx';
import Status from '../components/Status.jsx';

export default function ModelPerformance() {
  const { data, loading, error } = useFetch(api.getModel, []);

  return (
    <>
      <h2>Model Performance</h2>
      <Status loading={loading} error={error} />

      {data && (
        <>
          <div className="grid kpis">
            <KpiCard label="Customers" value={data.rows.toLocaleString()} />
            <KpiCard label="Training / test split" value={`${data.trainRows.toLocaleString()} / ${data.testRows.toLocaleString()}`} />
            <KpiCard label="Interested customers" value={`${data.interestedRatePct}%`} />
            <KpiCard label="Best model" value={data.bestModel} />
          </div>

          <div className="card">
            <h3>Model comparison (test set)</h3>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Model</th><th>Accuracy</th><th>Precision</th><th>Recall</th><th>F1</th><th>ROC-AUC</th></tr>
                </thead>
                <tbody>
                  {data.metrics.map((m) => (
                    <tr key={m.model} className={m.model === data.bestModel ? 'best-row' : ''}>
                      <td>{m.model}</td><td>{m.accuracy}</td><td>{m.precision}</td><td>{m.recall}</td><td>{m.f1}</td><td>{m.rocAuc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="insight">ROC-AUC is the main metric because only about 24% of customers are interested (imbalanced data).</p>
          </div>

          <div className="grid charts">
            <ChartCard title="ROC curve (Gradient Boosting)" insight="The further the blue line is above the dotted diagonal, the better the model separates interested customers.">
              <ResponsiveContainer>
                <LineChart data={data.roc} margin={{ bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" dataKey="fpr" domain={[0, 1]} label={{ value: 'False positive rate', position: 'bottom' }} />
                  <YAxis type="number" domain={[0, 1]} />
                  <Tooltip />
                  <ReferenceLine segment={[{ x: 0, y: 0 }, { x: 1, y: 1 }]} stroke="#9ca3af" strokeDasharray="4 4" />
                  <Line type="monotone" dataKey="tpr" name="True positive rate" stroke="#2563eb" dot={false} strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Feature importance" insight="How much the ROC-AUC drops when a feature is shuffled (permutation importance).">
              <ResponsiveContainer>
                <BarChart data={data.importance} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis type="category" dataKey="feature" width={150} />
                  <Tooltip />
                  <Bar dataKey="importance" fill="#7c3aed" />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          <div className="grid charts">
            <div className="card">
              <h3>Confusion matrix (threshold 50%)</h3>
              <table className="matrix">
                <thead>
                  <tr><th></th><th>Predicted: not interested</th><th>Predicted: interested</th></tr>
                </thead>
                <tbody>
                  <tr><th>Actually not interested</th><td>{data.confusion.tn.toLocaleString()}</td><td>{data.confusion.fp.toLocaleString()}</td></tr>
                  <tr><th>Actually interested</th><td>{data.confusion.fn.toLocaleString()}</td><td>{data.confusion.tp.toLocaleString()}</td></tr>
                </tbody>
              </table>
              <p className="insight">The model catches most interested customers (high recall) but also flags some who are not (lower precision).</p>
            </div>

            <div className="card">
              <h3>Business value: contact budget</h3>
              <table>
                <thead>
                  <tr><th>Customers called</th><th>Interested reached</th><th>Hit rate</th><th>Lift vs random</th></tr>
                </thead>
                <tbody>
                  {data.budgetTable.map((b) => (
                    <tr key={b.budget}>
                      <td>Top {b.budget}%</td><td>{b.reachedPct}%</td><td>{b.hitRatePct}%</td><td>{b.lift}x</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="insight">Calling the top-ranked customers first reaches many more interested people than calling at random.</p>
            </div>
          </div>
        </>
      )}
    </>
  );
}
