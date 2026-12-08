import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="page">
      <nav className="navbar">
        <Link to="/" className="brand">Interview Room</Link>
        <div className="nav-links">
          <NavLink to="/" end>Dashboard</NavLink>
          <NavLink to="/history">History</NavLink>
        </div>
        <div className="spacer" />
        <span className="muted">{user.name}</span>
        <button className="btn btn-small" onClick={handleLogout}>Log out</button>
      </nav>
      <main className="container">
        <Outlet />
      </main>
    </div>
  );
}
