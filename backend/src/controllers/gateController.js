const pool = require('../config/db');

/**
 * POST /api/gate
 * 출입 기록 등록 (출입 관리자 전용)
 * action: 'entry' | 'exit'
 */
const createGateRecord = async (req, res) => {
    const { work_order_id, action, worker_count, note } = req.body;
    const gate_user_id = req.user.id;

    if (!work_order_id || !action) {
        return res.status(400).json({ success: false, message: '작업 ID와 출입 구분은 필수입니다.' });
    }

    try {
        // 해당 work_order가 approved 상태인지 확인
        const wo = await pool.query('SELECT status FROM work_orders WHERE id = $1', [work_order_id]);
        if (wo.rows.length === 0) {
            return res.status(404).json({ success: false, message: '작업을 찾을 수 없습니다.' });
        }
        if (action === 'entry' && wo.rows[0].status !== 'approved') {
            return res.status(400).json({ success: false, message: '출입 승인된 작업만 입장 처리할 수 있습니다.' });
        }

        const result = await pool.query(
            `INSERT INTO gate_records (work_order_id, gate_user_id, action, worker_count, note)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
            [work_order_id, gate_user_id, action, worker_count, note]
        );

        req.io.emit('gate:record_added', {
            workOrderId: work_order_id,
            action,
            worker_count,
            recorded_at: result.rows[0].recorded_at,
        });

        res.status(201).json({ success: true, message: `${action === 'entry' ? '입장' : '퇴장'} 처리되었습니다.`, data: result.rows[0] });
    } catch (err) {
        console.error('createGateRecord error:', err);
        res.status(500).json({ success: false, message: '서버 오류가 발생했습니다.' });
    }
};

/**
 * GET /api/gate/:workOrderId
 * 특정 작업의 출입 기록 조회
 */
const getGateRecords = async (req, res) => {
    const { workOrderId } = req.params;
    try {
        const result = await pool.query(
            `SELECT g.*, u.name AS gate_user_name
       FROM gate_records g
       LEFT JOIN users u ON g.gate_user_id = u.id
       WHERE g.work_order_id = $1
       ORDER BY g.recorded_at DESC`,
            [workOrderId]
        );
        res.json({ success: true, data: result.rows });
    } catch (err) {
        console.error('getGateRecords error:', err);
        res.status(500).json({ success: false, message: '서버 오류가 발생했습니다.' });
    }
};

module.exports = { createGateRecord, getGateRecords };
