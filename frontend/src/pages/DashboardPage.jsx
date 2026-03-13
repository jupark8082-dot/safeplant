import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { io } from 'socket.io-client';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import {
    LayoutDashboard, Server, Users, Wrench, ShieldAlert,
    Calendar, MapPin, Search, ChevronRight
} from 'lucide-react';

export default function DashboardPage() {
    const { user } = useAuth();
    const navigate = useNavigate();

    const [workOrders, setWorkOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({ total: 0, active: 0, pending: 0, workers: 0 });
    const [socketStatus, setSocketStatus] = useState('connecting'); // connecting, connected, error
    const [lastEvent, setLastEvent] = useState(null); // 마지막 수신된 이벤트 메시지

    const fetchOrders = async () => {
        try {
            const res = await api.get('/work-orders');
            const data = res.data.data;
            setWorkOrders(data);

            const activeWo = data.filter(w => w.status === 'in_progress');
            // 간이 통계: 작업자 수는 상세 조회를 안 했으므로 목록에선 미상.
            // (현업용이라면 API에 worker_count 서브쿼리가 추가되어야 함)
            setStats({
                total: data.length,
                pending: data.filter(w => w.status === 'pending' || w.status === 'supervisor_approved').length,
                active: activeWo.length,
                workers: activeWo.length * 2 // 임시 추정치
            });
        } finally { setLoading(false); }
    };

    useEffect(() => {
        fetchOrders();

        // Socket.io 연결 (JWT나 세션이 없어도 토큰을 헤더에 실어보낼 수 있지만, 현재는 전역 개방 상태)
        const socket = io('http://localhost:5000');

        socket.on('connect', () => {
            setSocketStatus('connected');
        });

        socket.on('disconnect', () => {
            setSocketStatus('error');
        });

        // 백엔드에서 발송하는 이벤트 리스너
        socket.on('work_order:new', (data) => {
            setLastEvent(`[신규 등록] ${data.title} (#${data.workOrderId})`);
            fetchOrders(); // 데이터 갱신
        });

        socket.on('work_order:status_changed', (data) => {
            setLastEvent(`[상태 변경] 작업 #${data.workOrderId} → ${data.status}`);
            fetchOrders();
        });

        socket.on('gate:record_added', (data) => {
            setLastEvent(`[출입 관리] 작업 #${data.workOrderId} - ${data.action === 'entry' ? '입장' : '퇴장'} (${data.worker_count}명)`);
            // 상태 변경이 아니므로 목록 갱신은 불필요하지만 통계를 위해 갱신
            fetchOrders();
        });

        socket.on('tbm:completed', (data) => {
            setLastEvent(`[TBM 완료] 작업 #${data.workOrderId} (확인: ${data.worker_count_confirmed}명)`);
        });

        // 정리(Cleanup)
        return () => {
            socket.disconnect();
        };
    }, []);

    const activeOrders = workOrders.filter(w => w.status === 'in_progress');
    const todayOrders = workOrders.slice(0, 5); // 최근 5개

    return (
        <div className="page" style={{ maxWidth: 1200 }}>
            <div className="page-header">
                <div>
                    <h1 className="page-title"><LayoutDashboard size={22} /> 현장 실시간 모니터링</h1>
                    <p className="page-sub">{user.department_name} 관할 전체 작업 구역의 상태를 실시간 감시합니다.</p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    {lastEvent && (
                        <div className="live-toast">
                            <span className="live-dot" /> {lastEvent}
                        </div>
                    )}
                    <div className={`socket-badge ${socketStatus}`}>
                        <Server size={14} />
                        {socketStatus === 'connected' ? '실시간 동기화 중' : '연결 중...'}
                    </div>
                </div>
            </div>

            {/* 대시보드 핵심 지표 (KPIs) */}
            <div className="dash-grid">
                <div className="dash-card">
                    <div className="dash-icon bg-blue"><Wrench size={24} /></div>
                    <div className="dash-info">
                        <p className="dash-label">전체 계획 작업</p>
                        <h2 className="dash-val">{stats.total}<span>건</span></h2>
                    </div>
                </div>
                <div className="dash-card border-green">
                    <div className="dash-icon bg-green"><ShieldAlert size={24} /></div>
                    <div className="dash-info">
                        <p className="dash-label">현재 진행 중 (TBM 완료)</p>
                        <h2 className="dash-val text-green">{stats.active}<span>건</span></h2>
                    </div>
                </div>
                <div className="dash-card">
                    <div className="dash-icon bg-orange"><Users size={24} /></div>
                    <div className="dash-info">
                        <p className="dash-label">현장 체류 인원 (추정)</p>
                        <h2 className="dash-val">{stats.workers}<span>명</span></h2>
                    </div>
                </div>
                <div className="dash-card">
                    <div className="dash-icon bg-gray"><Calendar size={24} /></div>
                    <div className="dash-info">
                        <p className="dash-label">수리/승인 대기</p>
                        <h2 className="dash-val">{stats.pending}<span>건</span></h2>
                    </div>
                </div>
            </div>

            <div className="dash-main">
                {/* 진행 중인 라이브 작업 */}
                <div className="dash-col" style={{ flex: 2 }}>
                    <div className="section-header">
                        <h3>🔴 라이브 모니터링 (현재 작업 중)</h3>
                    </div>
                    {loading ? <div className="loading-state">동기화 중...</div> : activeOrders.length === 0 ? (
                        <div className="empty-state">
                            <ShieldAlert size={40} />
                            <p>현재 진행 중인 작업이 없습니다.</p>
                        </div>
                    ) : (
                        <div className="gate-card-list">
                            {activeOrders.map(wo => (
                                <div key={wo.id} className="gate-card live-card" onClick={() => navigate(`/work-orders/${wo.id}`)}>
                                    <div style={{ width: 4, background: 'var(--green)', borderRadius: 2, marginRight: 12, alignSelf: 'stretch' }} />
                                    <div className="gate-card-info">
                                        <div className="wo-card-top">
                                            <StatusBadge status={wo.status} />
                                            <span className="wo-id">#{wo.id}</span>
                                            <span className="tag-live">LIVE</span>
                                        </div>
                                        <h3>{wo.title}</h3>
                                        <div className="wo-meta">
                                            {wo.location && <span><MapPin size={13} /> {wo.location}</span>}
                                            {wo.company_name && <span><Users size={13} /> {wo.company_name} 업체 투입</span>}
                                        </div>
                                    </div>
                                    <ChevronRight size={18} color="var(--text-muted)" />
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* 최근 예정/종료 작업 우측 패널 */}
                <div className="dash-col" style={{ flex: 1 }}>
                    <div className="section-header">
                        <h3>최근 작업 흐름</h3>
                        <button className="icon-btn-sm" onClick={() => navigate('/work-orders')}>전체보기</button>
                    </div>
                    <div className="recent-list">
                        {todayOrders.map(wo => (
                            <div key={wo.id} className="recent-item" onClick={() => navigate(`/work-orders/${wo.id}`)}>
                                <StatusBadge status={wo.status} />
                                <div style={{ flex: 1, minWidth: 0, marginLeft: 8 }}>
                                    <p className="recent-title">{wo.title}</p>
                                    <p className="recent-sub">{wo.scheduled_date?.split('T')[0]}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
