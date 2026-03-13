import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
    LayoutDashboard, ClipboardList, DoorOpen,
    ShieldCheck, LogOut, User, Building2,
} from 'lucide-react';

const NAV_BY_ROLE = {
    admin: [
        { to: '/dashboard', icon: LayoutDashboard, label: '실시간 대시보드' },
        { to: '/work-orders', icon: ClipboardList, label: '작업 현황' },
    ],
    supervisor: [
        { to: '/supervisor', icon: ShieldCheck, label: 'TBM 점검' },
        { to: '/work-orders', icon: ClipboardList, label: '작업 목록' },
    ],
    subcontractor: [
        { to: '/register', icon: ClipboardList, label: '작업 사전 등록' },
        { to: '/work-orders', icon: LayoutDashboard, label: '내 작업 목록' },
    ],
    gate: [
        { to: '/gate', icon: DoorOpen, label: '출입 관리' },
        { to: '/work-orders', icon: ClipboardList, label: '작업 조회' },
    ],
};

const ROLE_LABELS = {
    admin: '관리자',
    supervisor: '현장 감독관',
    subcontractor: '업체 담당자',
    gate: '출입 관리자',
};

export default function Layout({ children }) {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const navItems = NAV_BY_ROLE[user?.role] || [];

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <div className="layout">
            {/* 사이드바 */}
            <aside className="sidebar">
                <div className="sidebar-logo">
                    <ShieldCheck size={24} />
                    <span>SafePlant</span>
                </div>

                <nav className="sidebar-nav">
                    {navItems.map(({ to, icon: Icon, label }) => (
                        <NavLink
                            key={to}
                            to={to}
                            className={({ isActive }) =>
                                `nav-item ${isActive ? 'active' : ''}`
                            }
                        >
                            <Icon size={20} />
                            <span>{label}</span>
                        </NavLink>
                    ))}
                </nav>

                <div className="sidebar-footer">
                    <div className="sidebar-user">
                        <div className="user-avatar">
                            <User size={18} />
                        </div>
                        <div className="user-info">
                            <p className="user-name">{user?.name}</p>
                            <p className="user-role">{ROLE_LABELS[user?.role]}</p>
                            {user?.company_name && (
                                <p className="user-company">
                                    <Building2 size={11} /> {user.company_name}
                                </p>
                            )}
                        </div>
                    </div>
                    <button onClick={handleLogout} className="logout-btn">
                        <LogOut size={16} />
                        <span>로그아웃</span>
                    </button>
                </div>
            </aside>

            {/* 메인 컨텐츠 */}
            <main className="main-content">
                {children}
            </main>
        </div>
    );
}
