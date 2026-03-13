import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import {
    ArrowLeft, Users, Wrench, DoorOpen, ShieldCheck,
    Calendar, MapPin, Building2, CheckCircle2, XCircle, Clock
} from 'lucide-react';

const NEXT_STATUS = {
    supervisor: { pending: 'supervisor_approved', in_progress: 'completed' },
    admin: { supervisor_approved: 'approved', in_progress: 'completed' },
};
const NEXT_LABEL = {
    supervisor_approved: '감독관 승인',
    approved: '최종 승인',
    completed: '작업 완료',
};
const REJECT_STATUS = {
    supervisor: { pending: 'rejected' },
    admin: { supervisor_approved: 'rejected' },
};

export default function WorkOrderDetailPage() {
    const { id } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();

    const [detail, setDetail] = useState(null);
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(false);

    const fetchDetail = async () => {
        try {
            const res = await api.get(`/work-orders/${id}`);
            setDetail(res.data.data);
        } catch { navigate('/work-orders'); }
        finally { setLoading(false); }
    };

    useEffect(() => { fetchDetail(); }, [id]);

    const handleStatusChange = async () => {
        const nextStatus = NEXT_STATUS[user.role]?.[detail.status];
        if (!nextStatus) return;
        setUpdating(true);
        try {
            await api.patch(`/work-orders/${id}/status`, { status: nextStatus });
            await fetchDetail();
        } catch (err) {
            alert(err.response?.data?.message || '상태 변경 오류');
        } finally { setUpdating(false); }
    };

    const handleReject = async () => {
        const rejectStatus = REJECT_STATUS[user.role]?.[detail.status];
        if (!rejectStatus) return;
        if (!window.confirm('작업 의뢰를 반려하시겠습니까?')) return;
        setUpdating(true);
        try {
            await api.patch(`/work-orders/${id}/status`, { status: rejectStatus });
            await fetchDetail();
        } catch (err) {
            alert(err.response?.data?.message || '반려 처리 오류');
        } finally { setUpdating(false); }
    };

    if (loading) return <div className="loading-state">불러오는 중...</div>;
    if (!detail) return null;

    const nextStatus = NEXT_STATUS[user.role]?.[detail.status];

    return (
        <div className="page">
            <div className="page-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <button className="icon-btn" onClick={() => navigate('/work-orders')}>
                        <ArrowLeft size={18} />
                    </button>
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                            <StatusBadge status={detail.status} />
                            <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>#{detail.id}</span>
                        </div>
                        <h1 className="page-title" style={{ fontSize: 20 }}>{detail.title}</h1>
                    </div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                    {REJECT_STATUS[user.role]?.[detail.status] && (
                        <button className="btn-secondary" onClick={handleReject} disabled={updating}>
                            반려 처리
                        </button>
                    )}
                    {nextStatus && (
                        <button className="btn-primary" onClick={handleStatusChange} disabled={updating}>
                            {updating ? '처리 중...' : NEXT_LABEL[nextStatus]}
                        </button>
                    )}
                </div>
            </div>

            <div className="detail-grid">
                {/* 기본 정보 */}
                <div className="detail-card full">
                    <h3 className="card-title"><Building2 size={16} /> 작업 기본 정보</h3>
                    <div className="info-grid">
                        <div className="info-item"><span>업체명</span><strong>{detail.company_name || '-'}</strong></div>
                        <div className="info-item"><span>담당자</span><strong>{detail.subcontractor_name}</strong></div>
                        <div className="info-item"><span>감독관</span><strong>{detail.supervisor_name || '-'}</strong></div>
                        <div className="info-item"><span>부서</span><strong>{detail.department_name || '-'}</strong></div>
                        <div className="info-item">
                            <span><MapPin size={13} /> 작업 위치</span>
                            <strong>{detail.location || '-'}</strong>
                        </div>
                        <div className="info-item">
                            <span><Calendar size={13} /> 예정일</span>
                            <strong>{detail.scheduled_date?.split('T')[0]}</strong>
                        </div>
                    </div>
                    {detail.description && (
                        <p style={{ marginTop: 12, fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                            {detail.description}
                        </p>
                    )}
                </div>

                {/* 투입 작업자 */}
                <div className="detail-card">
                    <h3 className="card-title"><Users size={16} /> 투입 작업자 ({detail.workers.length}명)</h3>
                    {detail.workers.length === 0 ? (
                        <p className="empty-text">등록된 작업자 없음</p>
                    ) : (
                        <div className="worker-list">
                            {detail.workers.map((w) => (
                                <div key={w.id} className="worker-item">
                                    <div>
                                        <p className="worker-name">{w.name}</p>
                                        <p className="worker-meta">{w.phone}</p>
                                    </div>
                                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                                        {w.safety_training_valid
                                            ? <span className="tag tag-green"><CheckCircle2 size={12} /> 교육 유효</span>
                                            : <span className="tag tag-red"><XCircle size={12} /> 교육 만료</span>
                                        }
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* 반입 장비 */}
                <div className="detail-card">
                    <h3 className="card-title"><Wrench size={16} /> 반입 장비 ({detail.equipments.length}건)</h3>
                    {detail.equipments.length === 0 ? (
                        <p className="empty-text">등록된 장비 없음</p>
                    ) : (
                        <div className="equip-list">
                            {detail.equipments.map((e) => (
                                <div key={e.id} className="equip-item">
                                    <div>
                                        <p className="equip-name">{e.name}</p>
                                        {e.model && <p className="equip-meta">{e.model}</p>}
                                    </div>
                                    <span className="tag tag-blue">×{e.quantity}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* TBM 기록 */}
                {detail.tbm && (
                    <div className="detail-card">
                        <h3 className="card-title"><ShieldCheck size={16} /> TBM 점검 결과</h3>
                        <div className="tbm-checks">
                            {[
                                ['check_ppe', 'PPE 착용 확인'],
                                ['check_toolbox', '공구/장비 점검'],
                                ['check_hazard_identified', '위험 요소 인지'],
                                ['check_emergency_plan', '비상 대응 계획'],
                                ['check_permit', '작업 허가서 확인'],
                            ].map(([key, label]) => (
                                <div key={key} className="tbm-item">
                                    {detail.tbm[key]
                                        ? <CheckCircle2 size={16} color="var(--green)" />
                                        : <XCircle size={16} color="var(--red)" />
                                    }
                                    <span>{label}</span>
                                </div>
                            ))}
                        </div>
                        {detail.tbm.special_notes && (
                            <p className="tbm-note">📝 {detail.tbm.special_notes}</p>
                        )}
                        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>
                            확인 인원: {detail.tbm.worker_count_confirmed}명 · 감독관: {detail.tbm.supervisor_name}
                        </p>
                    </div>
                )}

                {/* 출입 기록 */}
                {detail.gate_records.length > 0 && (
                    <div className="detail-card">
                        <h3 className="card-title"><DoorOpen size={16} /> 출입 기록</h3>
                        <div className="gate-list">
                            {detail.gate_records.map((g) => (
                                <div key={g.id} className="gate-item">
                                    <span className={`tag ${g.action === 'entry' ? 'tag-green' : 'tag-orange'}`}>
                                        {g.action === 'entry' ? '입장' : '퇴장'}
                                    </span>
                                    <span style={{ fontSize: 13 }}>{g.worker_count}명</span>
                                    <span style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 'auto' }}>
                                        <Clock size={12} /> {new Date(g.recorded_at).toLocaleString('ko-KR')}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
