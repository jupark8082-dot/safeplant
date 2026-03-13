const fs = require('fs');
const path = require('path');
const pool = require('../config/db');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

async function initDB() {
    try {
        const schemaPath = path.join(__dirname, 'schema.sql');
        const schema = fs.readFileSync(schemaPath, 'utf8');

        console.log('⏳ 데이터베이스 초기화 중...');
        await pool.query(schema);
        console.log('✅ 데이터베이스 초기화 및 시드 데이터 삽입 완료!');
        process.exit(0);
    } catch (err) {
        console.error('❌ 데이터베이스 초기화 실패:');
        console.error(err);
        process.exit(1);
    }
}

initDB();
