const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true },
    email: {
      type: String, required: [true, 'Email is required'], unique: true, lowercase: true, trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Email is not valid'],
    },
    password: { type: String, required: [true, 'Password is required'], select: false }, // never returned by default
    phone: { type: String },
    role: { type: String, enum: ['customer', 'agent', 'admin'], default: 'customer' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Customer', customerSchema);
