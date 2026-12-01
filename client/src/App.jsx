import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Predict from './pages/Predict.jsx';
import CallList from './pages/CallList.jsx';
import ModelPerformance from './pages/ModelPerformance.jsx';
import Insights from './pages/Insights.jsx';

export default function App() {
  return (
    <>
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/" element={<Predict />} />
          <Route path="/call-list" element={<CallList />} />
          <Route path="/model" element={<ModelPerformance />} />
          <Route path="/insights" element={<Insights />} />
        </Routes>
      </main>
    </>
  );
}
