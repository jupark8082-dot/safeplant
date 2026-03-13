import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

/**
 * 인증 필요 라우트 보호
 * allowedRoles 미지정 시 로그인만 확인, 지정 시 역할까지 검사
 */
export default function PrivateRoute({ children, allowedRoles }) {
    const { user, loading } = useAuth();

    if (loading) return null; // 세션 복원 중 빈 화면

    if (!user) return <Navigate to="/login" replace />;

    if (allowedRoles && !allowedRoles.includes(user.role)) {
        return <Navigate to="/unauthorized" replace />;
    }

    return children;
}
