import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import {
    DoorOpen, XCircle, ChevronRight,
    Calendar, MapPin, Users, RefreshCw, LogIn, LogOut as LogOutIcon
} from 'lucide-react';

export default function GatePage() {
    const navigate = useNavigate();
    const [workOrders, setWorkOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState(null); // 처리 중인 work_order id
    const [gateModal, setGateModal] = useState(null); // { id, action }

    const fetchOrders = async () => {
        setLoading(true);
        try {
            const res = await api.get('/work-orders');
            setWorkOrders(res.data.data);
        } finally { setLoading(false); }
    };

    useEffect(() => { fetchOrders(); }, []);


    // 입장/퇴장 기록
    const handleGateRecord = async (workerCount) => {
        if (!gateModal) return;
        setProcessing(gateModal.id);
        try {
            await api.post('/gate', {
                work_order_id: gateModal.id,
                action: gateModal.action,
                worker_count: parseInt(workerCount),
            });
            setGateModal(null);
            await fetchOrders();
        } catch (err) {
            alert(err.response?.data?.message || '처리 오류');
        } finally { setProcessing(null); }
    };

    const approved = workOrders.filter((w) => w.status === 'approved');
    const active = workOrders.filter((w) => w.status === 'in_progress');

    return (
        <div className="page">
            <div className="page-header">
                <div>
                    <h1 className="page-title"><DoorOpen size={22} /> 출입 관리</h1>
                    <p className="page-sub">사전 등록된 작업의 출입을 관리합니다.</p>
                </div>
                <button className="icon-btn" onClick={fetchOrders}><RefreshCw size={16} /></button>
            </div>

            {/* 요약 카드 */}
            <div className="gate-summary">

                <div className="summary-card blue">
                    <p className="summary-num">{approved.length}</p>
                    <p className="summary-label">출입 승인됨</p>
                </div>
                <div className="summary-card green">
                    <p className="summary-num">{active.length}</p>
                    <p className="summary-label">현재 작업 중</p>
                </div>
            </div>

            {loading ? <div className="loading-state">불러오는 중...</div> : (
                <>

                    {/* 승인된 작업 (입장 처리 가능) */}
                    {approved.length > 0 && (
                        <section className="gate-section">
                            <h2 className="section-title">✅ 출입 승인됨 — 입장 처리 대기 ({approved.length})</h2>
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
                                            <button className="btn-entry" onClick={() => setGateModal({ id: wo.id, action: 'entry' })}>
                                                <LogIn size={15} /> 입장 처리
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

                    {/* 작업 중 (퇴장 처리 가능) */}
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
                                            <button className="btn-exit" onClick={() => setGateModal({ id: wo.id, action: 'exit' })}>
                                                <LogOutIcon size={15} /> 퇴장 처리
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

                    {workOrders.length === 0 && (
                        <div className="empty-state">
                            <DoorOpen size={40} />
                            <p>처리할 작업이 없습니다.</p>
                        </div>
                    )}
                </>
            )}

            {/* 인원 입력 모달 */}
            {gateModal && (
                <GateModal
                    action={gateModal.action}
                    onConfirm={handleGateRecord}
                    onClose={() => setGateModal(null)}
                />
            )}
        </div>
    );
}

function GateModal({ action, onConfirm, onClose }) {
    const [count, setCount] = useState('');
    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-box" onClick={(e) => e.stopPropagation()}>
                <h3>{action === 'entry' ? '입장 인원 확인' : '퇴장 인원 확인'}</h3>
                <p>실제 {action === 'entry' ? '입장' : '퇴장'} 인원 수를 입력하세요.</p>
                <input
                    type="number" min="1"
                    value={count}
                    onChange={(e) => setCount(e.target.value)}
                    placeholder="인원 수"
                    autoFocus
                />
                <div className="modal-actions">
                    <button className="btn-secondary" onClick={onClose}>취소</button>
                    <button
                        className={action === 'entry' ? 'btn-approve' : 'btn-exit'}
                        onClick={() => { if (count > 0) onConfirm(count); }}
                        disabled={!count || count < 1}
                    >
                        {action === 'entry' ? <><LogIn size={14} /> 입장 확인</> : <><LogOutIcon size={14} /> 퇴장 확인</>}
                    </button>
                </div>
            </div>
        </div>
    );
}
