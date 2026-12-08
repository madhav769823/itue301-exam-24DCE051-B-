import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../api';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' });
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setLoading(true);
    try {
      if (isRegister) {
        await apiFetch('/auth/register', { method: 'POST', body: form });
        setIsRegister(false);
        setMessage('Registered! Please log in.');
      } else {
        const data = await apiFetch('/auth/login', { method: 'POST', body: { email: form.email, password: form.password } });
        login(data.customer, data.token);
        navigate(data.customer.role === 'agent' ? '/agent' : '/my-parcels');
      }
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page narrow">
      <h2>{isRegister ? 'Create account' : 'Login'}</h2>
      <form onSubmit={handleSubmit}>
        {isRegister && (
          <>
            <label>Name <input name="name" value={form.name} onChange={handleChange} required /></label>
            <label>Phone <input name="phone" value={form.phone} onChange={handleChange} /></label>
          </>
        )}
        <label>Email <input name="email" type="email" value={form.email} onChange={handleChange} required /></label>
        <label>Password <input name="password" type="password" value={form.password} onChange={handleChange} required /></label>
        <button type="submit" disabled={loading}>{loading ? 'Please wait…' : isRegister ? 'Register' : 'Login'}</button>
      </form>
      {message && <p className="message">{message}</p>}
      <p>
        {isRegister ? 'Already have an account?' : 'New customer?'}{' '}
        <button className="link-btn" onClick={() => { setIsRegister(!isRegister); setMessage(''); }}>
          {isRegister ? 'Login' : 'Register'}
        </button>
      </p>
    </div>
  );
}
