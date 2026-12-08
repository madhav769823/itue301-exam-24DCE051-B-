import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { token, role, customer, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="navbar">
      <span className="brand">SwiftParcel</span>
      {!token && <Link to="/">Login</Link>}
      {token && <Link to="/book">Book Parcel</Link>}
      {token && <Link to="/my-parcels">My Parcels</Link>}
      {role === 'agent' && <Link to="/agent">Agent Panel</Link>}
      {token && (
        <span className="nav-right">
          {customer?.name} <button onClick={handleLogout}>Logout</button>
        </span>
      )}
    </nav>
  );
}
