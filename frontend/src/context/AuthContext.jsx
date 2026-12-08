import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

// Reads the saved login (so a page refresh does not log the user out)
function loadSaved() {
  try { return JSON.parse(localStorage.getItem('swiftparcel-auth')) || {}; } catch { return {}; }
}

export function AuthProvider({ children }) {
  const saved = loadSaved();
  const [customer, setCustomer] = useState(saved.customer || null);
  const [token, setToken] = useState(saved.token || null);
  const [role, setRole] = useState(saved.role || null);

  const login = (customerData, jwtToken) => {
    setCustomer(customerData);
    setToken(jwtToken);
    setRole(customerData.role);
    localStorage.setItem('swiftparcel-auth', JSON.stringify({ customer: customerData, token: jwtToken, role: customerData.role }));
  };

  const logout = () => {
    setCustomer(null);
    setToken(null);
    setRole(null);
    localStorage.removeItem('swiftparcel-auth');
  };

  return <AuthContext.Provider value={{ customer, token, role, login, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
