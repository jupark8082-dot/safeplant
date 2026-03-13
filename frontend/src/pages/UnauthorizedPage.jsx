import { ShieldOff } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
export default function UnauthorizedPage() {
    const navigate = useNavigate();
    return (
        <div className="page-placeholder error">
            <ShieldOff size={48} />
            <h2>접근 권한이 없습니다</h2>
            <p>이 페이지에 접근할 수 있는 권한이 없습니다.</p>
            <button className="btn-primary" onClick={() => navigate(-1)}>돌아가기</button>
        </div>
    );
}
