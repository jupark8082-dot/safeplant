const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth');
const {
    getWorkOrders,
    getWorkOrderById,
    createWorkOrder,
    updateStatus,
} = require('../controllers/workOrderController');

router.get('/', authenticate, getWorkOrders);
router.get('/:id', authenticate, getWorkOrderById);
router.post('/', authenticate, authorize('subcontractor', 'admin'), createWorkOrder);
router.patch('/:id/status', authenticate, authorize('gate', 'supervisor', 'admin'), updateStatus);

module.exports = router;
