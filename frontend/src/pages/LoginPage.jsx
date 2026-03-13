import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { ShieldCheck, LogIn, AlertCircle, Loader2 } from 'lucide-react';

const ROLE_LABELS = {
    admin: '관리자',
    supervisor: '현장 감독관',
    subcontractor: '업체 담당자',
    gate: '출입 관리자',
};

const ROLE_DASHBOARDS = {
    admin: '/dashboard',
    supervisor: '/supervisor',
    subcontractor: '/register',
    gate: '/gate',
};

export default function LoginPage() {
    const { login } = useAuth();
    const navigate = useNavigate();

    const [form, setForm] = useState({ username: '', password: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
        setError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const user = await login(form.username, form.password);
            navigate(ROLE_DASHBOARDS[user.role] || '/dashboard');
        } catch (err) {
            setError(err.response?.data?.message || '로그인 중 오류가 발생했습니다.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-bg">
            <div className="login-card">
                {/* 로고 영역 */}
                <div className="login-logo">
                    <div className="logo-icon">
                        <ShieldCheck size={36} strokeWidth={1.8} />
                    </div>
                    <div>
                        <h1 className="logo-title">SafePlant</h1>
                        <p className="logo-sub">발전소 작업자 안전 모니터링 시스템</p>
                    </div>
                </div>

                <div className="login-divider" />

                {/* 로그인 폼 */}
                <form onSubmit={handleSubmit} className="login-form">
                    <div className="form-group">
                        <label htmlFor="username">아이디</label>
                        <input
                            id="username"
                            name="username"
                            type="text"
                            autoComplete="username"
                            placeholder="아이디를 입력하세요"
                            value={form.username}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="password">비밀번호</label>
                        <input
                            id="password"
                            name="password"
                            type="password"
                            autoComplete="current-password"
                            placeholder="비밀번호를 입력하세요"
                            value={form.password}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    {error && (
                        <div className="login-error">
                            <AlertCircle size={16} />
                            <span>{error}</span>
                        </div>
                    )}

                    <button type="submit" className="login-btn" disabled={loading}>
                        {loading ? (
                            <><Loader2 size={18} className="spin" /> 로그인 중...</>
                        ) : (
                            <><LogIn size={18} /> 로그인</>
                        )}
                    </button>
                </form>

                {/* 테스트 계정 안내 */}
                <div className="test-accounts">
                    <p className="test-title">테스트 계정 (비밀번호: password123)</p>
                    <div className="test-grid">
                        {[
                            { id: 'admin01', role: 'admin' },
                            { id: 'super01', role: 'supervisor' },
                            { id: 'sub01', role: 'subcontractor' },
                            { id: 'gate01', role: 'gate' },
                        ].map((acc) => (
                            <button
                                key={acc.id}
                                type="button"
                                className="test-chip"
                                onClick={() => setForm({ username: acc.id, password: 'password123' })}
                            >
                                <span className={`role-dot role-${acc.role}`} />
                                {ROLE_LABELS[acc.role]}
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
