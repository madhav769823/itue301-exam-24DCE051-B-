// Presentational component: gets data + onCancel via props, never calls the API itself.
const STATUS_COLORS = {
  booked: '#2563eb',            // blue
  'in-transit': '#ea580c',      // orange
  'out-for-delivery': '#7c3aed',// purple
  delivered: '#16a34a',         // green
  cancelled: '#6b7280',         // grey
};

export default function ParcelCard({ trackingId, destinationCity, weightKg, serviceType, status, charge, onCancel }) {
  return (
    <div className="parcel-card">
      <div className="card-top">
        <strong>{trackingId}</strong>
        <span className="pill" style={{ backgroundColor: STATUS_COLORS[status] }}>{status}</span>
      </div>
      {serviceType === 'express' && <span className="express-tag">EXPRESS</span>}
      <p>Destination: {destinationCity}</p>
      <p>Weight: {weightKg} kg</p>
      <p>Service: {serviceType}</p>
      <p>Charge: ₹{charge}</p>
      {status === 'booked' && <button className="cancel-btn" onClick={() => onCancel(trackingId)}>Cancel</button>}
    </div>
  );
}
