const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);

// Run with: npm run seed   (adds 4 hubs, one NOT operational, plus an agent account)
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Hub = require('../models/Hub');
const Customer = require('../models/Customer');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await Hub.deleteMany({});
  await Hub.insertMany([
    { name: 'Vadodara Central Hub', city: 'Vadodara', pincode: '390001', isOperational: true },
    { name: 'Ahmedabad Main Hub', city: 'Ahmedabad', pincode: '380001', isOperational: true },
    { name: 'Surat Hub', city: 'Surat', pincode: '395003', isOperational: true },
    { name: 'Rajkot Hub (closed)', city: 'Rajkot', pincode: '360001', isOperational: false },
  ]);
  // Agent account: role is set directly here, because /register always creates customers
  const exists = await Customer.findOne({ email: 'agent@swiftparcel.com' });
  if (!exists) {
    await Customer.create({ name: 'Demo Agent', email: 'agent@swiftparcel.com', password: await bcrypt.hash('agent123', 10), phone: '9999999999', role: 'agent' });
  }
  console.log('Seeded 4 hubs and agent@swiftparcel.com / agent123');
  await mongoose.disconnect();
})();
