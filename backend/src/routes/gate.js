const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth');
const { createGateRecord, getGateRecords } = require('../controllers/gateController');

router.post('/', authenticate, authorize('gate', 'admin'), createGateRecord);
router.get('/:workOrderId', authenticate, getGateRecords);

module.exports = router;
