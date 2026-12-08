const parcelEvents = require('../events/parcelEvents');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Simulates sending an SMS (takes 2 seconds). Runs in the background.
parcelEvents.on('parcel-booked', async ({ trackingId, destinationCity, email }) => {
  try {
    console.log(`[NOTIFY] start ${new Date().toISOString()} -> ${email} (${trackingId} to ${destinationCity})`);
    await delay(2000);
    console.log(`[NOTIFY] done  ${new Date().toISOString()} -> SMS sent for ${trackingId}`);
  } catch (err) {
    // Never let a listener crash the server
    console.error('[NOTIFY] failed:', err.message);
  }
});
