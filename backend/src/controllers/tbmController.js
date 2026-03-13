const pool = require('../config/db');

/**
 * POST /api/tbm
 * TBM 결과 등록 (현장 감독관 전용)
 * TBM 등록 완료 시 work_order 상태를 자동으로 'in_progress'로 전환
 */
const createTbm = async (req, res) => {
    const {
        work_order_id,
        check_ppe,
        check_toolbox,
        check_hazard_identified,
        check_emergency_plan,
        check_permit,
        special_notes,
        worker_count_confirmed,
    } = req.body;
    const supervisor_id = req.user.id;

    if (!work_order_id) {
        return res.status(400).json({ success: false, message: '작업 ID는 필수입니다.' });
    }

    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // 작업 상태 확인
        const wo = await client.query('SELECT status FROM work_orders WHERE id = $1', [work_order_id]);
        if (wo.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ success: false, message: '작업을 찾을 수 없습니다.' });
        }
        if (wo.rows[0].status !== 'approved') {
            await client.query('ROLLBACK');
            return res.status(400).json({ success: false, message: '출입 승인된 작업에만 TBM을 등록할 수 있습니다.' });
        }

        // TBM 기록 저장
        const tbmResult = await client.query(
            `INSERT INTO tbm_records
        (work_order_id, supervisor_id, check_ppe, check_toolbox, check_hazard_identified,
         check_emergency_plan, check_permit, special_notes, worker_count_confirmed)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
            [work_order_id, supervisor_id, check_ppe, check_toolbox, check_hazard_identified,
                check_emergency_plan, check_permit, special_notes, worker_count_confirmed]
        );

        // work_order 상태를 'in_progress'로 자동 전환
        await client.query(
            `UPDATE work_orders SET status = 'in_progress', updated_at = NOW() WHERE id = $1`,
            [work_order_id]
        );

        await client.query('COMMIT');

        // 실시간 대시보드 브로드캐스트
        req.io.emit('tbm:completed', {
            workOrderId: work_order_id,
            status: 'in_progress',
            worker_count_confirmed,
        });
        req.io.emit('work_order:status_changed', {
            workOrderId: work_order_id,
            status: 'in_progress',
        });

        res.status(201).json({ success: true, message: 'TBM이 등록되었습니다. 작업이 시작됩니다.', data: tbmResult.rows[0] });
    } catch (err) {
        await client.query('ROLLBACK');
        console.error('createTbm error:', err);
        res.status(500).json({ success: false, message: '서버 오류가 발생했습니다.' });
    } finally {
        client.release();
    }
};

/**
 * GET /api/tbm/:workOrderId
 * 특정 작업의 TBM 기록 조회
 */
const getTbmByWorkOrder = async (req, res) => {
    const { workOrderId } = req.params;
    try {
        const result = await pool.query(
            `SELECT t.*, u.name AS supervisor_name
       FROM tbm_records t
       LEFT JOIN users u ON t.supervisor_id = u.id
       WHERE t.work_order_id = $1
       ORDER BY t.created_at DESC`,
            [workOrderId]
        );
        res.json({ success: true, data: result.rows });
    } catch (err) {
        console.error('getTbmByWorkOrder error:', err);
        res.status(500).json({ success: false, message: '서버 오류가 발생했습니다.' });
    }
};

module.exports = { createTbm, getTbmByWorkOrder };
