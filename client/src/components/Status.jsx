// Shows "Loading..." or the error message; renders nothing when data is ready.
export default function Status({ loading, error }) {
  if (loading) return <p className="status">Loading...</p>;
  if (error) return <p className="status error">Could not load data: {error}</p>;
  return null;
}
