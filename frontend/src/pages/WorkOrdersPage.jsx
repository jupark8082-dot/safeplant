import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import {
    ClipboardList, Search, RefreshCw,
    Calendar, MapPin, Users, ChevronRight, Plus
} from 'lucide-react';

export default function WorkOrdersPage() {
    const { user } = useAuth();
    const navigate = useNavigate();

    const [workOrders, setWorkOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [filterStatus, setFilterStatus] = useState('');

    const fetchWorkOrders = async () => {
        setLoading(true);
        try {
            const params = {};
            if (filterStatus) params.status = filterStatus;
            const res = await api.get('/work-orders', { params });
            setWorkOrders(res.data.data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchWorkOrders(); }, [filterStatus]);

    const filtered = workOrders.filter((wo) =>
        wo.title.includes(search) ||
        (wo.location || '').includes(search) ||
        (wo.company_name || '').includes(search)
    );

    return (
        <div className="page">
            {/* 헤더 */}
            <div className="page-header">
                <div>
                    <h1 className="page-title">
                        <ClipboardList size={22} /> 작업 목록
                    </h1>
                    <p className="page-sub">전체 {workOrders.length}건의 작업이 등록되어 있습니다.</p>
                </div>
                {user.role === 'subcontractor' && (
                    <button className="btn-primary" onClick={() => navigate('/register')}>
                        <Plus size={16} /> 새 작업 등록
                    </button>
                )}
            </div>

            {/* 필터 바 */}
            <div className="filter-bar">
                <div className="search-input-wrap">
                    <Search size={16} />
                    <input
                        type="text"
                        placeholder="작업명, 위치, 업체명 검색..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
                <div className="filter-chips">
                    {['', 'pending', 'supervisor_approved', 'approved', 'rejected', 'in_progress', 'completed'].map((s) => (
                        <button
                            key={s}
                            className={`filter-chip ${filterStatus === s ? 'active' : ''}`}
                            onClick={() => setFilterStatus(s)}
                        >
                            {s === '' ? '전체' :
                                s === 'pending' ? '등록 완료' :
                                    s === 'supervisor_approved' ? '감독관 승인' :
                                        s === 'approved' ? '최종 승인' :
                                            s === 'rejected' ? '반려' :
                                                s === 'in_progress' ? '작업 중' : '완료'}
                        </button>
                    ))}
                </div>
                <button className="icon-btn" onClick={fetchWorkOrders} title="새로고침">
                    <RefreshCw size={16} />
                </button>
            </div>

            {/* 목록 */}
            {loading ? (
                <div className="loading-state">불러오는 중...</div>
            ) : filtered.length === 0 ? (
                <div className="empty-state">
                    <ClipboardList size={40} />
                    <p>등록된 작업이 없습니다.</p>
                </div>
            ) : (
                <div className="work-order-list">
                    {filtered.map((wo) => (
                        <div
                            key={wo.id}
                            className="work-order-card"
                            onClick={() => navigate(`/work-orders/${wo.id}`)}
                        >
                            <div className="wo-card-left">
                                <div className="wo-card-top">
                                    <StatusBadge status={wo.status} />
                                    <span className="wo-id">#{wo.id}</span>
                                </div>
                                <h3 className="wo-title">{wo.title}</h3>
                                <div className="wo-meta">
                                    {wo.location && <span><MapPin size={13} /> {wo.location}</span>}
                                    {wo.company_name && <span><Users size={13} /> {wo.company_name}</span>}
                                    <span><Calendar size={13} /> {wo.scheduled_date?.split('T')[0]}</span>
                                </div>
                            </div>
                            <ChevronRight size={18} className="wo-arrow" />
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
