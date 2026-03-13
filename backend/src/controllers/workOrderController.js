const pool = require('../config/db');

/**
 * GET /api/work-orders
 * 작업 목록 조회 (역할별 필터링)
 * - admin: 자신의 부서에 속한 작업 전체
 * - supervisor: 자신이 담당인 작업
 * - subcontractor: 자신이 등록한 작업
 * - gate: 모든 pending/approved 작업
 */
const getWorkOrders = async (req, res) => {
    const { role, id, department_id } = req.user;
    const { status, date } = req.query;

    let query = `
    SELECT wo.*,
           u_sub.name AS subcontractor_name, u_sub.company_name,
           u_sup.name AS supervisor_name,
           d.name     AS department_name
    FROM work_orders wo
    LEFT JOIN users u_sub ON wo.subcontractor_id = u_sub.id
    LEFT JOIN users u_sup ON wo.supervisor_id    = u_sup.id
    LEFT JOIN departments d ON wo.department_id  = d.id
    WHERE 1=1
  `;
    const params = [];
    let paramIdx = 1;

    if (role === 'admin' && department_id) {
        query += ` AND wo.department_id = $${paramIdx++}`;
        params.push(department_id);
    } else if (role === 'supervisor') {
        query += ` AND (wo.supervisor_id = $${paramIdx} OR wo.status = 'pending')`;
        params.push(id);
        paramIdx++;
    } else if (role === 'subcontractor') {
        query += ` AND wo.subcontractor_id = $${paramIdx++}`;
        params.push(id);
    } else if (role === 'gate') {
        query += ` AND wo.status IN ('approved', 'in_progress', 'completed')`;
    }

    if (status) {
        query += ` AND wo.status = $${paramIdx++}`;
        params.push(status);
    }
    if (date) {
        query += ` AND wo.scheduled_date = $${paramIdx++}`;
        params.push(date);
    }

    query += ` ORDER BY wo.scheduled_date DESC, wo.created_at DESC`;

    try {
        const result = await pool.query(query, params);
        res.json({ success: true, data: result.rows });
    } catch (err) {
        console.error('getWorkOrders error:', err);
        res.status(500).json({ success: false, message: '서버 오류가 발생했습니다.' });
    }
};

/**
 * GET /api/work-orders/:id
 * 작업 상세 조회 (작업자, 장비, TBM 포함)
 */
const getWorkOrderById = async (req, res) => {
    const { id } = req.params;
    try {
        const workOrder = await pool.query(
            `SELECT wo.*,
              u_sub.name AS subcontractor_name, u_sub.company_name,
              u_sup.name AS supervisor_name,
              d.name AS department_name
       FROM work_orders wo
       LEFT JOIN users u_sub ON wo.subcontractor_id = u_sub.id
       LEFT JOIN users u_sup ON wo.supervisor_id    = u_sup.id
       LEFT JOIN departments d ON wo.department_id  = d.id
       WHERE wo.id = $1`,
            [id]
        );
        if (workOrder.rows.length === 0) {
            return res.status(404).json({ success: false, message: '작업을 찾을 수 없습니다.' });
        }

        const workers = await pool.query('SELECT * FROM workers WHERE work_order_id = $1', [id]);
        const equipments = await pool.query('SELECT * FROM equipments WHERE work_order_id = $1', [id]);
        const tbm = await pool.query(
            `SELECT t.*, u.name AS supervisor_name FROM tbm_records t
       LEFT JOIN users u ON t.supervisor_id = u.id
       WHERE t.work_order_id = $1 ORDER BY t.created_at DESC LIMIT 1`,
            [id]
        );
        const gateRecords = await pool.query(
            `SELECT g.*, u.name AS gate_user_name FROM gate_records g
       LEFT JOIN users u ON g.gate_user_id = u.id
       WHERE g.work_order_id = $1 ORDER BY g.recorded_at DESC`,
            [id]
        );

        res.json({
            success: true,
            data: {
                ...workOrder.rows[0],
                workers: workers.rows,
                equipments: equipments.rows,
                tbm: tbm.rows[0] || null,
                gate_records: gateRecords.rows,
            },
        });
    } catch (err) {
        console.error('getWorkOrderById error:', err);
        res.status(500).json({ success: false, message: '서버 오류가 발생했습니다.' });
    }
};

/**
 * POST /api/work-orders
 * 작업 신규 등록 (업체 담당자 전용)
 */
const createWorkOrder = async (req, res) => {
    const { title, description, location, scheduled_date, supervisor_id, department_id, workers, equipments } = req.body;
    const subcontractor_id = req.user.id;

    if (!title || !scheduled_date) {
        return res.status(400).json({ success: false, message: '작업명과 예정일은 필수입니다.' });
    }

    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        const woResult = await client.query(
            `INSERT INTO work_orders (title, description, location, scheduled_date, subcontractor_id, supervisor_id, department_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
            [title, description, location, scheduled_date, subcontractor_id, supervisor_id, department_id]
        );
        const workOrderId = woResult.rows[0].id;

        if (workers && workers.length > 0) {
            for (const w of workers) {
                const isValid = w.safety_training_date
                    ? new Date(w.safety_training_date) >= new Date(Date.now() - 365 * 24 * 60 * 60 * 1000)
                    : false;
                await client.query(
                    `INSERT INTO workers (work_order_id, name, birth_date, phone, safety_training_date, safety_training_valid)
           VALUES ($1,$2,$3,$4,$5,$6)`,
                    [workOrderId, w.name, w.birth_date, w.phone, w.safety_training_date, isValid]
                );
            }
        }

        if (equipments && equipments.length > 0) {
            for (const e of equipments) {
                await client.query(
                    `INSERT INTO equipments (work_order_id, name, model, quantity, note)
           VALUES ($1,$2,$3,$4,$5)`,
                    [workOrderId, e.name, e.model, e.quantity || 1, e.note]
                );
            }
        }

        await client.query('COMMIT');

        // Socket.io로 관리자/출입 관리자에게 새 작업 등록 알림
        req.io.emit('work_order:new', { workOrderId, title, status: 'pending' });

        res.status(201).json({ success: true, message: '작업이 등록되었습니다.', data: woResult.rows[0] });
    } catch (err) {
        await client.query('ROLLBACK');
        console.error('createWorkOrder error:', err);
        res.status(500).json({ success: false, message: '서버 오류가 발생했습니다.' });
    } finally {
        client.release();
    }
};

const updateStatus = async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    const { role } = req.user;

    const allowedTransitions = {
        supervisor: { pending: ['supervisor_approved', 'rejected'], in_progress: ['completed'] },
        admin: { supervisor_approved: ['approved', 'rejected'], in_progress: ['completed'] },
        // gate 권한은 작업 상태를 직접 변경하지 못하게 함
    };

    try {
        const current = await pool.query('SELECT status FROM work_orders WHERE id = $1', [id]);
        if (current.rows.length === 0) {
            return res.status(404).json({ success: false, message: '작업을 찾을 수 없습니다.' });
        }

        const currentStatus = current.rows[0].status;
        const allowedTargets = allowedTransitions[role]?.[currentStatus] || [];

        if (!allowedTargets.includes(status)) {
            return res.status(403).json({ success: false, message: `현재 상태(${currentStatus})에서 ${status}으로 변경할 권한이 없습니다.` });
        }

        let updateQuery = `UPDATE work_orders SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *`;
        let queryParams = [status, id];

        if (role === 'supervisor' && status === 'supervisor_approved') {
            updateQuery = `UPDATE work_orders SET status = $1, supervisor_id = $3, department_id = $4, updated_at = NOW() WHERE id = $2 RETURNING *`;
            queryParams.push(req.user.id);
            queryParams.push(req.user.department_id);
        }

        const result = await pool.query(updateQuery, queryParams);

        // 실시간 대시보드 상태 업데이트 브로드캐스트
        req.io.emit('work_order:status_changed', { workOrderId: parseInt(id), status, updatedAt: result.rows[0].updated_at });

        res.json({ success: true, message: '상태가 업데이트되었습니다.', data: result.rows[0] });
    } catch (err) {
        console.error('updateStatus error:', err);
        res.status(500).json({ success: false, message: '서버 오류가 발생했습니다.' });
    }
};

module.exports = { getWorkOrders, getWorkOrderById, createWorkOrder, updateStatus };
