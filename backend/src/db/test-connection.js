/**
 * DB 연결 테스트 스크립트
 * 실행: node src/db/test-connection.js
 */
const pool = require('../config/db');
require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });

async function testConnection() {
    try {
        const result = await pool.query('SELECT NOW() as current_time, current_database() as db_name');
        console.log('✅ DB 연결 성공!');
        console.log(`   DB명: ${result.rows[0].db_name}`);
        console.log(`   서버 시간: ${result.rows[0].current_time}`);
        process.exit(0);
    } catch (err) {
        console.error('❌ DB 연결 실패:', err.message);
        console.error('   .env 파일의 DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD를 확인하세요.');
        process.exit(1);
    }
}

testConnection();
