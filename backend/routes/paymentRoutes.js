const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
    getPaymentParams,
    renderCheckout,
    handleNotify,
    handleReturn,
    handleCancel,
    getPaymentStatus,
} = require('../controllers/paymentController');

// Only logged-in users can start a payment
router.post('/params', protect, getPaymentParams);
// Check status of a payment started by the logged-in user
router.get('/status/:orderId', protect, getPaymentStatus);
// Hosted checkout page that posts the form to PayHere (order ID is random)
router.get('/checkout/:orderId', renderCheckout);
// Public routes: PayHere calls these. They check the md5sig hash instead of a JWT.
router.post('/notify', handleNotify);
router.get('/return', handleReturn);
router.get('/cancel', handleCancel);

module.exports = router;
