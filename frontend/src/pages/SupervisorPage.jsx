import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import {
    ShieldCheck, RefreshCw, ChevronRight, CheckCircle2,
    Calendar, MapPin, Users
} from 'lucide-react';

export default function SupervisorPage() {
    const navigate = useNavigate();
    const [workOrders, setWorkOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [tbmModal, setTbmModal] = useState(null); // TBM 폼 모달 열기용 데이터

    const fetchOrders = async () => {
        setLoading(true);
        try {
            // 감독관 본인이 담당인 작업만 조회됨 (백엔드에서 처리)
            const res = await api.get('/work-orders');
            setWorkOrders(res.data.data);
        } finally { setLoading(false); }
    };

    useEffect(() => { fetchOrders(); }, []);

    const handleTbmSubmit = async (formData) => {
        try {
            await api.post('/tbm', formData);
            setTbmModal(null);
            await fetchOrders();
        } catch (err) {
            alert(err.response?.data?.message || 'TBM 등록 오류');
        }
    };

    const pending = workOrders.filter((w) => w.status === 'pending');
    const supervisorApproved = workOrders.filter((w) => w.status === 'supervisor_approved');
    const approved = workOrders.filter((w) => w.status === 'approved');
    const active = workOrders.filter((w) => w.status === 'in_progress');

    return (
        <div className="page">
            <div className="page-header">
                <div>
                    <h1 className="page-title"><ShieldCheck size={22} /> 현장 TBM 점검</h1>
                    <p className="page-sub">작업 개시 전 안전 점검을 수행하고 작업을 통제합니다.</p>
                </div>
                <button className="icon-btn" onClick={fetchOrders}><RefreshCw size={16} /></button>
            </div>

            <div className="gate-summary">
                <div className="summary-card orange">
                    <p className="summary-num">{pending.length}</p>
                    <p className="summary-label">승인 대기</p>
                </div>
                <div className="summary-card blue">
                    <p className="summary-num">{approved.length}</p>
                    <p className="summary-label">TBM 대기 (점검 가능)</p>
                </div>
                <div className="summary-card green">
                    <p className="summary-num">{active.length}</p>
                    <p className="summary-label">현재 작업 관리 중</p>
                </div>
            </div>

            {loading ? <div className="loading-state">불러오는 중...</div> : (
                <>
                    {/* 승인 대기 */}
                    {pending.length > 0 && (
                        <section className="gate-section">
                            <h2 className="section-title">⏳ 1차 승인 대기 ({pending.length})</h2>
                            <div className="gate-card-list">
                                {pending.map((wo) => (
                                    <div key={wo.id} className="gate-card">
                                        <div className="gate-card-info" onClick={() => navigate(`/work-orders/${wo.id}`)}>
                                            <StatusBadge status={wo.status} />
                                            <h3>{wo.title}</h3>
                                            <div className="wo-meta">
                                                {wo.company_name && <span><Users size={13} /> {wo.company_name}</span>}
                                                {wo.location && <span><MapPin size={13} /> {wo.location}</span>}
                                                <span><Calendar size={13} /> {wo.scheduled_date?.split('T')[0]}</span>
                                            </div>
                                        </div>
                                        <div className="gate-card-actions">
                                            <button className="btn-detail" onClick={() => navigate(`/work-orders/${wo.id}`)}>
                                                <ChevronRight size={15} />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}

                    {/* 관리자 승인 대기 */}
                    {supervisorApproved.length > 0 && (
                        <section className="gate-section">
                            <h2 className="section-title">⏳ 관리자 승인 대기 ({supervisorApproved.length})</h2>
                            <div className="gate-card-list">
                                {supervisorApproved.map((wo) => (
                                    <div key={wo.id} className="gate-card">
                                        <div className="gate-card-info" onClick={() => navigate(`/work-orders/${wo.id}`)}>
                                            <StatusBadge status={wo.status} />
                                            <h3>{wo.title}</h3>
                                            <div className="wo-meta">
                                                {wo.company_name && <span><Users size={13} /> {wo.company_name}</span>}
                                                {wo.location && <span><MapPin size={13} /> {wo.location}</span>}
                                                <span><Calendar size={13} /> {wo.scheduled_date?.split('T')[0]}</span>
                                            </div>
                                        </div>
                                        <div className="gate-card-actions">
                                            <button className="btn-detail" onClick={() => navigate(`/work-orders/${wo.id}`)}>
                                                <ChevronRight size={15} />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}

                    {/* TBM 대기 */}
                    {approved.length > 0 && (
                        <section className="gate-section">
                            <h2 className="section-title">📝 TBM 점검 대기 ({approved.length})</h2>
                            <div className="gate-card-list">
                                {approved.map((wo) => (
                                    <div key={wo.id} className="gate-card">
                                        <div className="gate-card-info" onClick={() => navigate(`/work-orders/${wo.id}`)}>
                                            <StatusBadge status={wo.status} />
                                            <h3>{wo.title}</h3>
                                            <div className="wo-meta">
                                                {wo.company_name && <span><Users size={13} /> {wo.company_name}</span>}
                                                {wo.location && <span><MapPin size={13} /> {wo.location}</span>}
                                                <span><Calendar size={13} /> {wo.scheduled_date?.split('T')[0]}</span>
                                            </div>
                                        </div>
                                        <div className="gate-card-actions">
                                            <button className="btn-approve" onClick={() => setTbmModal(wo)}>
                                                <CheckCircle2 size={15} /> TBM 진행
                                            </button>
                                            <button className="btn-detail" onClick={() => navigate(`/work-orders/${wo.id}`)}>
                                                <ChevronRight size={15} />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}

                    {/* 작업 중 (완료 처리 가능) */}
                    {active.length > 0 && (
                        <section className="gate-section">
                            <h2 className="section-title">🔧 현재 작업 중 ({active.length})</h2>
                            <div className="gate-card-list">
                                {active.map((wo) => (
                                    <div key={wo.id} className="gate-card">
                                        <div className="gate-card-info" onClick={() => navigate(`/work-orders/${wo.id}`)}>
                                            <StatusBadge status={wo.status} />
                                            <h3>{wo.title}</h3>
                                            <div className="wo-meta">
                                                {wo.company_name && <span><Users size={13} /> {wo.company_name}</span>}
                                                {wo.location && <span><MapPin size={13} /> {wo.location}</span>}
                                            </div>
                                        </div>
                                        <div className="gate-card-actions">
                                            <button className="btn-secondary" onClick={() => navigate(`/work-orders/${wo.id}`)}>
                                                상세/완료 처리
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}

                    {workOrders.filter(w => w.status === 'pending' || w.status === 'supervisor_approved' || w.status === 'approved' || w.status === 'in_progress').length === 0 && (
                        <div className="empty-state">
                            <ShieldCheck size={40} />
                            <p>현재 점검하거나 관리할 작업이 없습니다.</p>
                        </div>
                    )}
                </>
            )}

            {/* TBM 모달 폼 */}
            {tbmModal && (
                <TbmModal
                    workOrder={tbmModal}
                    onConfirm={handleTbmSubmit}
                    onClose={() => setTbmModal(null)}
                />
            )}
        </div>
    );
}

function TbmModal({ workOrder, onConfirm, onClose }) {
    const [form, setForm] = useState({
        check_ppe: false,
        check_toolbox: false,
        check_hazard_identified: false,
        check_emergency_plan: false,
        check_permit: false,
        worker_count_confirmed: '',
        special_notes: '',
    });
    const [submitting, setSubmitting] = useState(false);

    const toggleCheck = (field) => setForm(p => ({ ...p, [field]: !p[field] }));
    const allChecked = form.check_ppe && form.check_toolbox && form.check_hazard_identified && form.check_emergency_plan && form.check_permit;

    const handleSubmit = async () => {
        if (!form.worker_count_confirmed || form.worker_count_confirmed < 1) {
            alert('정확한 실제 작업 인원을 입력하세요.'); return;
        }
        setSubmitting(true);
        await onConfirm({ ...form, work_order_id: workOrder.id, worker_count_confirmed: parseInt(form.worker_count_confirmed) });
    };

    return (
        <div className="modal-overlay" onClick={onClose} style={{ zIndex: 110 }}>
            <div className="tbm-modal-box" onClick={(e) => e.stopPropagation()}>
                <div style={{ marginBottom: 16 }}>
                    <h3 style={{ fontSize: 18, marginBottom: 4 }}>TBM (Tool Box Meeting) 점검</h3>
                    <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>작업명: {workOrder.title}</p>
                </div>

                <div className="tbm-checklist">
                    <label className="check-row" onClick={() => toggleCheck('check_ppe')}>
                        <input type="checkbox" readOnly checked={form.check_ppe} />
                        <span>개인보호장비(PPE) 착용 상태 확인</span>
                    </label>
                    <label className="check-row" onClick={() => toggleCheck('check_toolbox')}>
                        <input type="checkbox" readOnly checked={form.check_toolbox} />
                        <span>사용할 공구 및 장비 상태 점검 완료</span>
                    </label>
                    <label className="check-row" onClick={() => toggleCheck('check_hazard_identified')}>
                        <input type="checkbox" readOnly checked={form.check_hazard_identified} />
                        <span>작업장 위험 요소 인지 및 전파 완료</span>
                    </label>
                    <label className="check-row" onClick={() => toggleCheck('check_emergency_plan')}>
                        <input type="checkbox" readOnly checked={form.check_emergency_plan} />
                        <span>비상시 대피로 및 조치 계획 숙지</span>
                    </label>
                    <label className="check-row" onClick={() => toggleCheck('check_permit')}>
                        <input type="checkbox" readOnly checked={form.check_permit} />
                        <span>해당 구역 작업허가서 확인 완료</span>
                    </label>
                </div>

                <div className="form-group" style={{ marginTop: 16 }}>
                    <label>실제 참여 인원 *</label>
                    <input type="number" min="1" placeholder="인원 수 입력"
                        value={form.worker_count_confirmed} onChange={e => setForm(p => ({ ...p, worker_count_confirmed: e.target.value }))} />
                </div>
                <div className="form-group" style={{ marginTop: 16 }}>
                    <label>특이사항 (선택)</label>
                    <textarea rows={2} placeholder="특이사항 및 추가 안전 지시사항 입력"
                        value={form.special_notes} onChange={e => setForm(p => ({ ...p, special_notes: e.target.value }))} />
                </div>

                {!allChecked && <p className="form-error" style={{ marginTop: 12 }}>모든 체크리스트 항목을 확인해야 작업 시작이 가능합니다.</p>}

                <div className="form-actions" style={{ marginTop: 24, justifyContent: 'flex-end' }}>
                    <button className="btn-secondary" onClick={onClose}>취소</button>
                    <button className="btn-primary" onClick={handleSubmit} disabled={!allChecked || submitting}>
                        {submitting ? '등록 중...' : 'TBM 완료 및 작업 시작'}
                    </button>
                </div>
            </div>
        </div>
    );
}
