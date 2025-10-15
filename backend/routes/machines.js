const express = require('express');
const router = express.Router();
const Machine = require('../models/Machine');
const auth = require('../middleware/auth');

// Get all machines
router.get('/', async (req, res) => {
  try {
    const machines = await Machine.find().populate('owner', 'name walletAddress');
    res.json(machines);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Add a machine (only by authenticated user)
router.post('/', auth, async (req, res) => {
  const { name, description, image, rentPrice, location } = req.body;

  try {
    const newMachine = new Machine({
      name,
      description,
      image,
      rentPrice,
      location,
      owner: req.user.id
    });

    const machine = await newMachine.save();
    res.json(machine);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Get machine by ID
router.get('/:id', async (req, res) => {
  try {
    const machine = await Machine.findById(req.params.id).populate('owner', 'name walletAddress');
    if (!machine) {
      return res.status(404).json({ msg: 'Machine not found' });
    }
    res.json(machine);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Machine not found' });
    }
    res.status(500).send('Server Error');
  }
});

module.exports = router;