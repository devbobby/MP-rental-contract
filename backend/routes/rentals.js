const express = require('express');
const auth = require('../middleware/auth');
const Rental = require('../models/Rental');
const router = express.Router();

// Create rental
router.post('/', auth, async (req, res) => {
  try {
    const rental = new Rental({
      ...req.body,
      renter: req.user.id
    });
    const savedRental = await rental.save();
    await savedRental.populate('machine owner renter');
    res.status(201).json(savedRental);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Get user rentals
router.get('/my-rentals', auth, async (req, res) => {
  try {
    const rentals = await Rental.find({ renter: req.user.id })
      .populate('machine owner');
    res.json(rentals);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;