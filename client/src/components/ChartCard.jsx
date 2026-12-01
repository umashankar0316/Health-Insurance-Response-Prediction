// A white box with a title, a fixed-height area for the chart, and an optional one-line insight.
export default function ChartCard({ title, insight, height = 300, children }) {
  return (
    <div className="card">
      <h3>{title}</h3>
      <div style={{ width: '100%', height }}>{children}</div>
      {insight && <p className="insight">{insight}</p>}
    </div>
  );
}
