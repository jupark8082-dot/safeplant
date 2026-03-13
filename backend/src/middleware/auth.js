const jwt = require('jsonwebtoken');

/**
 * JWT 인증 미들웨어 - 모든 보호된 라우트에 적용
 */
const authenticate = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // "Bearer <token>"

    if (!token) {
        return res.status(401).json({ success: false, message: '인증 토큰이 없습니다.' });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded; // { id, username, role, department_id }
        next();
    } catch (err) {
        return res.status(401).json({ success: false, message: '유효하지 않거나 만료된 토큰입니다.' });
    }
};

/**
 * 역할(Role) 기반 접근 제어 미들웨어
 * 사용법: authorize('admin', 'supervisor')
 */
const authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({ success: false, message: '이 작업을 수행할 권한이 없습니다.' });
        }
        next();
    };
};

module.exports = { authenticate, authorize };
