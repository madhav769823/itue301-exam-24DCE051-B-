import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// No token -> go to login "/". If a role is required and does not match -> go to /my-parcels.
export default function ProtectedRoute({ children, role: requiredRole }) {
  const { token, role } = useAuth();
  if (!token) return <Navigate to="/" replace />;
  if (requiredRole && role !== requiredRole) return <Navigate to="/my-parcels" replace />;
  return children;
}
