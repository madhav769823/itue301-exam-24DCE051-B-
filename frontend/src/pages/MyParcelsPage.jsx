import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../api';
import ParcelCard from '../components/ParcelCard';

const FILTERS = ['All', 'booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];

export default function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('All');

  useEffect(() => {
    const loadParcels = async () => {
      try {
        const data = await apiFetch('/parcels/my', { token });
        setParcels(data.parcels);
      } catch (err) {
        if (err.status === 401) { logout(); navigate('/'); return; }
        setError('Unable to load your parcels. Please try again.');
      } finally {
        setLoading(false); // runs on success AND failure
      }
    };
    loadParcels();
  }, []);

  // Cancel: update just that parcel in state from the response (no re-fetch)
  const handleCancel = async (trackingId) => {
    const parcel = parcels.find((p) => p.trackingId === trackingId);
    try {
      const data = await apiFetch(`/parcels/${parcel._id}/cancel`, { method: 'PATCH', token });
      setParcels(parcels.map((p) => (p._id === parcel._id ? data.parcel : p)));
    } catch (err) {
      if (err.status === 401) { logout(); navigate('/'); return; }
      alert(err.message);
    }
  };

  // Filtering happens at render time on the already-fetched array
  const visible = filter === 'All' ? parcels : parcels.filter((p) => p.status === filter);

  if (loading) return <div className="page"><p>Loading your parcels…</p></div>;
  if (error) return <div className="page"><p className="message error">{error}</p></div>;

  return (
    <div className="page">
      <h2>My parcels</h2>
      <label>Filter by status{' '}
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          {FILTERS.map((f) => <option key={f} value={f}>{f}</option>)}
        </select>
      </label>
      {visible.length === 0 && <p>No parcels to show.</p>}
      <div className="card-grid">
        {visible.map((p) => (
          <ParcelCard key={p._id} trackingId={p.trackingId} destinationCity={p.destinationCity} weightKg={p.weightKg}
            serviceType={p.serviceType} status={p.status} charge={p.charge} onCancel={handleCancel} />
        ))}
      </div>
    </div>
  );
}
