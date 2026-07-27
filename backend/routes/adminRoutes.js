const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

router.get('/users', protect, adminOnly, adminController.getUsers);
router.delete('/users/:id', protect, adminOnly, adminController.deleteUser);
router.put('/users/:id/role', protect, adminOnly, adminController.updateUserRole);
router.get('/stats', protect, adminOnly, adminController.getSystemStats);

module.exports = router;
