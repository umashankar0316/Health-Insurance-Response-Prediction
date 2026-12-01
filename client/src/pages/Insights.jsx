import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import * as api from '../api.js';
import useFetch from '../hooks/useFetch.js';
import ChartCard from '../components/ChartCard.jsx';
import KpiCard from '../components/KpiCard.jsx';
import Status from '../components/Status.jsx';

const pct = (v) => `${v}%`;

export default function Insights() {
  const { data, loading, error } = useFetch(api.getModel, []);
  const ins = data?.insights;

  return (
    <>
      <h2>Data Insights</h2>
      <Status loading={loading} error={error} />

      {ins && (
        <>
          <div className="grid kpis">
            <KpiCard label="Interested customers" value={ins.classBalance.interested.toLocaleString()} />
            <KpiCard label="Not interested" value={ins.classBalance.notInterested.toLocaleString()} />
            <KpiCard label="Interest rate" value={`${data.interestedRatePct}%`} />
          </div>
          <p className="insight">Only about 1 in 4 customers is interested, so the data is imbalanced. That is why we use ROC-AUC and class weights.</p>

          <div className="grid charts">
            <ChartCard title="Interest rate by recommended policy category" insight="Some categories are almost never accepted, others about 47%.">
              <ResponsiveContainer>
                <BarChart data={ins.byPolicyCat}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="category" />
                  <YAxis tickFormatter={pct} />
                  <Tooltip formatter={(v) => `${v}%`} />
                  <Bar dataKey="ratePct" name="Interested" fill="#2563eb" />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Interest rate by age group (oldest person)" insight="Interest changes with age, so age is a useful feature.">
              <ResponsiveContainer>
                <BarChart data={ins.byAgeBand}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="band" />
                  <YAxis tickFormatter={pct} />
                  <Tooltip formatter={(v) => `${v}%`} />
                  <Bar dataKey="ratePct" name="Interested" fill="#0d9488" />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard
              title="Interest rate vs how common the region + policy combination is"
              insight="Customers with the same region and policy category (8+ = 8 or more). This is the model's strongest feature, but it describes how the dataset is built, so treat it with care for brand-new customers."
            >
              <ResponsiveContainer>
                <BarChart data={ins.byRegionCat.map((r) => ({ ...r, label: r.count >= 8 ? '8+' : String(r.count) }))}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="label" />
                  <YAxis tickFormatter={pct} />
                  <Tooltip formatter={(v) => `${v}%`} />
                  <Bar dataKey="ratePct" name="Interested" fill="#f59e0b" />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>
        </>
      )}
    </>
  );
}
