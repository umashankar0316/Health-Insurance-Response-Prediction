import { NavLink } from 'react-router-dom';

export default function Navbar() {
  return (
    <header className="navbar">
      <h1>🏥 Insurance Response Prediction</h1>
      <nav>
        <NavLink to="/" end>Predict</NavLink>
        <NavLink to="/call-list">Call List</NavLink>
        <NavLink to="/model">Model Performance</NavLink>
        <NavLink to="/insights">Data Insights</NavLink>
      </nav>
    </header>
  );
}
