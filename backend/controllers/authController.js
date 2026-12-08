const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');

// POST /api/v1/auth/register  (role is ALWAYS 'customer', whatever the client sends)
exports.register = async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;
    if (!password || password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }
    const hashed = await bcrypt.hash(password, 10);
    const customer = await Customer.create({ name, email, password: hashed, phone, role: 'customer' });
    res.status(201).json({
      success: true,
      customer: { id: customer._id, name: customer.name, email: customer.email, phone: customer.phone, role: customer.role },
    });
  } catch (err) {
    next(err); // ValidationError / duplicate email handled by global error handler
  }
};

// POST /api/v1/auth/login -> JWT with { id, role }, expires in 1 hour
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, message: 'Email and password are required' });

    const customer = await Customer.findOne({ email: email.toLowerCase() }).select('+password'); // password is select:false
    const ok = customer && (await bcrypt.compare(password, customer.password));
    if (!ok) return res.status(401).json({ success: false, message: 'Invalid email or password' });

    const token = jwt.sign({ id: customer._id, role: customer.role }, process.env.JWT_SECRET, { expiresIn: '1h' });
    res.status(200).json({
      success: true,
      token,
      customer: { id: customer._id, name: customer.name, email: customer.email, role: customer.role },
    });
  } catch (err) {
    next(err);
  }
};
