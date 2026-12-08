const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);


require('dotenv').config();
const mongoose = require('mongoose');
const app = require('./app');
require('./listeners/notificationListener'); // register the event listener ONCE at start

const PORT = process.env.PORT || 5000;

if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
  console.error('Missing MONGO_URI or JWT_SECRET in .env (see .env.example)');
  process.exit(1);
}

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB connected');
    app.listen(PORT, () => console.log(`SwiftParcel API running on port ${PORT}`));
  })
  .catch((err) => {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  });
