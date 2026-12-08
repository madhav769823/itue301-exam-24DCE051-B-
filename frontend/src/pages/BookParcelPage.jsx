import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../api';

export default function BookParcelPage() {
  const { token } = useAuth();
  const [hubs, setHubs] = useState([]);
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [serviceType, setServiceType] = useState('standard');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Load hubs for the dropdown (only operational ones are shown)
  useEffect(() => {
    apiFetch('/hubs').then((data) => setHubs(data.hubs.filter((h) => h.isOperational))).catch(() => setMessage('Could not load hubs'));
  }, []);

  // Derived value: calculated during render, NOT stored in state
  const weight = parseFloat(weightKg);
  const estimate = weight > 0 ? Math.round((50 + 20 * weight) * (serviceType === 'express' ? 1.5 : 1)) : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setSubmitting(true);
    try {
      const data = await apiFetch('/parcels', {
        method: 'POST', token,
        body: { originHubId, destinationCity, weightKg: weight, serviceType }, // no charge sent: the server calculates it
      });
      setMessage(`Parcel booked! Tracking ID: ${data.parcel.trackingId} (charge ₹${data.parcel.charge})`);
      setDestinationCity('');
      setWeightKg('');
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page narrow">
      <h2>Book a parcel</h2>
      <form onSubmit={handleSubmit}>
        <label>Origin hub
          <select value={originHubId} onChange={(e) => setOriginHubId(e.target.value)} required>
            <option value="">Select a hub</option>
            {hubs.map((h) => <option key={h._id} value={h._id}>{h.name} ({h.city})</option>)}
          </select>
        </label>
        <label>Destination city
          <input value={destinationCity} onChange={(e) => setDestinationCity(e.target.value)} required />
        </label>
        <label>Weight (kg)
          <input type="number" step="0.1" min="0.1" max="30" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} required />
        </label>
        <label>Service type
          <select value={serviceType} onChange={(e) => setServiceType(e.target.value)}>
            <option value="standard">standard</option>
            <option value="express">express</option>
          </select>
        </label>
        <p className="estimate">Estimated charge: ₹{estimate ?? '___'}</p>
        <button type="submit" disabled={submitting}>{submitting ? 'Booking…' : 'Book parcel'}</button>
      </form>
      {message && <p className="message">{message}</p>}
    </div>
  );
}
