const express = require('express');
const router = express.Router();
const {
  getAllOrders,
  getMyOrders,
  createOrder,
  uploadPaymentProof,
  cancelOrder,
  updateOrderStatus,
  deleteOrder,
} = require('../controllers/orderController');
const { verifyToken, isAdmin, isCustomer } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

// Customer
router.get('/my', verifyToken, isCustomer, getMyOrders);
router.post('/', verifyToken, isCustomer, createOrder);
router.post('/:id/payment-proof', verifyToken, isCustomer, upload.single('payment_proof'), uploadPaymentProof);
router.put('/:id/cancel', verifyToken, isCustomer, cancelOrder);

// Admin
router.get('/', verifyToken, isAdmin, getAllOrders);
router.put('/:id/status', verifyToken, isAdmin, updateOrderStatus);
router.delete('/:id', verifyToken, isAdmin, deleteOrder);

module.exports = router;