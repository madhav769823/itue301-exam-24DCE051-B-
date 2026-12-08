const Hub = require('../models/Hub');
const cache = require('../utils/cache');

const HUBS_KEY = 'hubs:all'; // single cache key -> invalidation is one cache.del()

// GET /api/v1/hubs  (cached for 60 s, X-Cache header shows HIT or MISS)
exports.getHubs = async (req, res, next) => {
  try {
    const cached = cache.get(HUBS_KEY);
    if (cached) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({ success: true, hubs: cached });
    }
    const hubs = await Hub.find().lean();
    cache.set(HUBS_KEY, hubs);
    res.set('X-Cache', 'MISS');
    res.status(200).json({ success: true, hubs });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/v1/hubs/:id  (agent) toggles isOperational and clears the cache
exports.toggleHub = async (req, res, next) => {
  try {
    const hub = await Hub.findById(req.params.id);
    if (!hub) return res.status(404).json({ success: false, message: 'Hub not found' });
    hub.isOperational = !hub.isOperational;
    await hub.save();
    cache.del(HUBS_KEY); // next GET will be a MISS and show the updated hub
    res.status(200).json({ success: true, hub });
  } catch (err) {
    next(err);
  }
};
