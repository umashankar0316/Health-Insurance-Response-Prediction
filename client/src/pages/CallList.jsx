import { useState } from 'react';
import * as api from '../api.js';
import useFetch from '../hooks/useFetch.js';
import KpiCard from '../components/KpiCard.jsx';
import Status from '../components/Status.jsx';

export default function CallList() {
  const [budget, setBudget] = useState(20);
  const [page, setPage] = useState(1);

  const { data, loading, error } = useFetch(() => api.getCallList({ budget, page }), [budget, page]);

  return (
    <>
      <h2>Call List: who should we call first?</h2>
      <p className="insight">
        The company cannot call everyone. Choose how many customers it can call, and the list below is ranked by predicted interest.
        These are the 10,177 test customers, so we also know who was really interested.
      </p>

      <div className="filters">
        <label>
          Contact budget
          <select value={budget} onChange={(e) => { setBudget(Number(e.target.value)); setPage(1); }}>
            {[10, 20, 30, 50].map((b) => <option key={b} value={b}>Call top {b}%</option>)}
          </select>
        </label>
      </div>

      <Status loading={loading} error={error} />

      {data && (
        <>
          <div className="grid kpis">
            <KpiCard label="Customers called" value={data.called.toLocaleString()} />
            <KpiCard label="Interested customers reached" value={`${data.reachedPct}%`} />
            <KpiCard label="Interested among those called" value={`${data.hitRatePct}%`} />
            <KpiCard label="If we called randomly" value={`${data.randomHitRatePct}%`} />
          </div>

          <div className="card">
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Rank</th><th>Customer ID</th><th>Age</th><th>Type</th><th>Policy cat.</th><th>Premium</th><th>Interest score</th><th>Really interested?</th></tr>
                </thead>
                <tbody>
                  {data.data.map((c) => (
                    <tr key={c.customerId}>
                      <td>{c.rank}</td><td>{c.customerId}</td><td>{c.upperAge}</td><td>{c.insuranceType}</td>
                      <td>{c.policyCategory}</td><td>€{c.premium.toLocaleString()}</td>
                      <td>{c.probabilityPct}%</td><td>{c.actual ? 'Yes' : 'No'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pagination">
              <button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
              <span>Page {data.page} of {data.pages}</span>
              <button disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
