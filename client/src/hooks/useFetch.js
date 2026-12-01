import { useEffect, useState } from 'react';

// Runs an async function and tracks loading / error / data.
// Re-runs whenever a value in `deps` changes (e.g. a filter).
export default function useFetch(fetcher, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false; // avoids setting state after a newer request started
    setLoading(true);
    setError('');
    fetcher()
      .then((result) => !ignore && setData(result))
      .catch((err) => !ignore && setError(err.response?.data?.message || err.message))
      .finally(() => !ignore && setLoading(false));
    return () => { ignore = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, loading, error };
}
