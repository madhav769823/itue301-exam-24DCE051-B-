const Parcel = require('../models/Parcel');
const Hub = require('../models/Hub');
const Customer = require('../models/Customer');
const calculateCharge = require('../utils/charge');
const generateTrackingId = require('../utils/trackingId');
const parcelEvents = require('../events/parcelEvents');

const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

// POST /api/v1/parcels
exports.createParcel = async (req, res, next) => {
  try {
    const { originHubId, destinationCity, weightKg, serviceType } = req.body;

    // (a) origin hub must exist and be operational
    const hub = await Hub.findById(originHubId);
    if (!hub || !hub.isOperational) {
      return res.status(400).json({ success: false, message: 'Origin hub does not exist or is not operational' });
    }

    // (b) charge is computed on the server - any client "charge" is ignored
    const charge = calculateCharge(weightKg, serviceType);

    // (c) + (d) unique trackingId, save, return 201
    const parcel = await Parcel.create({
      trackingId: generateTrackingId(),
      customerId: req.user.id,
      originHubId,
      destinationCity,
      weightKg,
      serviceType,
      charge,
    });

    // Send the response first, THEN do background work (does not block the API)
    res.status(201).json({ success: true, parcel });

    const customer = await Customer.findById(req.user.id);
    parcelEvents.emit('parcel-booked', {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      email: customer ? customer.email : 'unknown',
    });
  } catch (err) {
    if (!res.headersSent) next(err);
    else console.error('[ERROR] after response:', err.message);
  }
};

// GET /api/v1/parcels/my
exports.getMyParcels = async (req, res, next) => {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city');
    res.status(200).json({ success: true, parcels });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/v1/parcels/:id/cancel  (owner only, only while status is booked)
exports.cancelParcel = async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) return res.status(404).json({ success: false, message: 'Parcel not found' });
    if (String(parcel.customerId) !== req.user.id) {
      return res.status(403).json({ success: false, message: 'You can only cancel your own parcel' });
    }
    if (parcel.status !== 'booked') {
      return res.status(400).json({ success: false, message: 'Only booked parcels can be cancelled' });
    }
    parcel.status = 'cancelled';
    await parcel.save();
    await parcel.populate('originHubId', 'name city');
    res.status(200).json({ success: true, parcel });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/v1/parcels/:id/status  (agent) forward-only, one step at a time
exports.updateStatus = async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) return res.status(404).json({ success: false, message: 'Parcel not found' });

    const currentIndex = FLOW.indexOf(parcel.status);
    if (currentIndex === -1) {
      return res.status(400).json({ success: false, message: `Cannot update a ${parcel.status} parcel` });
    }
    if (currentIndex === FLOW.length - 1) {
      return res.status(400).json({ success: false, message: 'Parcel is already delivered' });
    }

    // If the agent sends { status }, it must be exactly the next step. If not sent, we move to the next step.
    const requested = req.body.status || FLOW[currentIndex + 1];
    if (FLOW.indexOf(requested) !== currentIndex + 1) {
      return res.status(400).json({
        success: false,
        message: `Invalid move. ${parcel.status} can only move to ${FLOW[currentIndex + 1]}`,
      });
    }
    parcel.status = requested;
    await parcel.save();
    res.status(200).json({ success: true, parcel });
  } catch (err) {
    next(err);
  }
};
