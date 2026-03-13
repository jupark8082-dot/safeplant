const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

const app = express();
const httpServer = http.createServer(app);
const io = new Server(httpServer, {
    cors: { origin: '*', methods: ['GET', 'POST', 'PATCH'] },
});

// ─── 미들웨어 ─────────────────────────────────────
app.use(cors());
app.use(express.json());

// ─── io 인스턴스를 req에 주입 (컨트롤러에서 사용) ──
app.use((req, _res, next) => {
    req.io = io;
    next();
});

// ─── 라우터 등록 ─────────────────────────────────
app.use('/api/auth', require('./routes/auth'));
app.use('/api/work-orders', require('./routes/workOrders'));
app.use('/api/gate', require('./routes/gate'));
app.use('/api/tbm', require('./routes/tbm'));

// ─── 헬스 체크 ───────────────────────────────────
app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', message: 'SafePlant API 서버가 정상 동작 중입니다.' });
});

// ─── 404 처리 ─────────────────────────────────────
app.use((_req, res) => {
    res.status(404).json({ success: false, message: '요청한 리소스를 찾을 수 없습니다.' });
});

// ─── Socket.io 연결 관리 ──────────────────────────
io.on('connection', (socket) => {
    console.log(`📡 클라이언트 연결: ${socket.id}`);
    socket.on('disconnect', () => {
        console.log(`❌ 클라이언트 연결 해제: ${socket.id}`);
    });
});

// ─── 서버 시작 ───────────────────────────────────
const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, () => {
    console.log(`🚀 SafePlant 서버 실행 중: http://localhost:${PORT}`);
    console.log(`   등록된 라우트: /api/auth | /api/work-orders | /api/gate | /api/tbm`);
});
