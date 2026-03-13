const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth');
const { createTbm, getTbmByWorkOrder } = require('../controllers/tbmController');

router.post('/', authenticate, authorize('supervisor', 'admin'), createTbm);
router.get('/:workOrderId', authenticate, getTbmByWorkOrder);

module.exports = router;
