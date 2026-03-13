-- ============================================================
-- SafePlant (발전소 작업자 안전 모니터링 시스템) DB 스키마
-- 실행 환경: PostgreSQL 15+
-- ============================================================

-- 기존 테이블 초기화 (개발 환경 재설정용, 순서 중요)
DROP TABLE IF EXISTS tbm_records CASCADE;
DROP TABLE IF EXISTS gate_records CASCADE;
DROP TABLE IF EXISTS equipments CASCADE;
DROP TABLE IF EXISTS workers CASCADE;
DROP TABLE IF EXISTS work_orders CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS departments CASCADE;

DROP TYPE IF EXISTS user_role CASCADE;
DROP TYPE IF EXISTS work_order_status CASCADE;
DROP TYPE IF EXISTS gate_action CASCADE;


-- ============================================================
-- 1. 부서 테이블 (departments)
--    관리자가 소속된 조직 단위. 관리자는 자신의 부서 하위 작업만 조회.
-- ============================================================
CREATE TABLE departments (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(100) NOT NULL UNIQUE,       -- 부서명 (예: '정비팀', '운영팀')
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 2. 사용자 테이블 (users)
--    모든 역할(관리자, 감독관, 업체담당자, 출입관리자)을 하나의 테이블로 관리.
-- ============================================================
CREATE TYPE user_role AS ENUM ('admin', 'supervisor', 'subcontractor', 'gate');

CREATE TABLE users (
    id              SERIAL PRIMARY KEY,
    username        VARCHAR(50)  NOT NULL UNIQUE,     -- 로그인 ID
    password_hash   VARCHAR(255) NOT NULL,            -- bcrypt 해시
    name            VARCHAR(100) NOT NULL,            -- 실명
    role            user_role    NOT NULL,
    department_id   INTEGER REFERENCES departments(id) ON DELETE SET NULL,
    company_name    VARCHAR(100),                     -- 업체담당자인 경우 소속 업체명
    is_active       BOOLEAN DEFAULT TRUE,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 3. 작업 의뢰 / 사전 등록 테이블 (work_orders)
--    하청업체 담당자가 사전 등록하는 작업 단위.
--    상태 흐름: pending → approved(출입승인) → in_progress(TBM완료/작업중) → completed
-- ============================================================
CREATE TYPE work_order_status AS ENUM (
    'pending',               -- 등록 완료, 감독관 1차 승인 대기
    'supervisor_approved',   -- 감독관 1차 승인 완료, 관리자 최종 승인 대기
    'approved',              -- 관리자 최종 승인 완료, 출입 가능
    'rejected',              -- 승인 반려됨
    'in_progress',           -- TBM 완료 후 현장 작업 중
    'completed'              -- 작업 종료
);

CREATE TABLE work_orders (
    id                  SERIAL PRIMARY KEY,
    title               VARCHAR(200) NOT NULL,         -- 작업 제목 (예: 3호기 터빈 점검)
    description         TEXT,                          -- 작업 상세 내용
    location            VARCHAR(200),                  -- 작업 위치/구역
    scheduled_date      DATE NOT NULL,                 -- 작업 예정일
    subcontractor_id    INTEGER NOT NULL REFERENCES users(id),     -- 등록한 업체 담당자
    supervisor_id       INTEGER REFERENCES users(id),  -- 담당 현장 감독관
    department_id       INTEGER REFERENCES departments(id),
    status              work_order_status DEFAULT 'pending',
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    updated_at          TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 4. 투입 작업자 테이블 (workers)
--    work_order에 사전 등록된 하청 작업자 목록.
-- ============================================================
CREATE TABLE workers (
    id                      SERIAL PRIMARY KEY,
    work_order_id           INTEGER NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
    name                    VARCHAR(100) NOT NULL,          -- 작업자 실명
    birth_date              DATE,                           -- 생년월일 (신원 확인용)
    phone                   VARCHAR(20),
    safety_training_date    DATE,                          -- 안전교육 이수일
    safety_training_valid   BOOLEAN DEFAULT FALSE,         -- 안전교육 유효 여부 (등록 시 애플리케이션에서 계산하여 저장)
    id_card_checked         BOOLEAN DEFAULT FALSE,         -- 신분증 확인 여부
    created_at              TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 5. 장비/자재 테이블 (equipments)
--    work_order에 사전 등록된 반입 장비 목록.
-- ============================================================
CREATE TABLE equipments (
    id              SERIAL PRIMARY KEY,
    work_order_id   INTEGER NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
    name            VARCHAR(100) NOT NULL,   -- 장비명 (예: 용접기, 고소작업차)
    model           VARCHAR(100),            -- 모델명
    quantity        INTEGER DEFAULT 1,
    note            TEXT,                    -- 특이사항
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 6. 출입 기록 테이블 (gate_records)
--    출입 관리자가 처리하는 실제 출입 이력.
-- ============================================================
CREATE TYPE gate_action AS ENUM ('entry', 'exit');

CREATE TABLE gate_records (
    id              SERIAL PRIMARY KEY,
    work_order_id   INTEGER NOT NULL REFERENCES work_orders(id),
    gate_user_id    INTEGER REFERENCES users(id),          -- 처리한 출입 관리자
    action          gate_action NOT NULL,                   -- 'entry' | 'exit'
    worker_count    INTEGER,                               -- 실제 출입 인원 수
    note            TEXT,
    recorded_at     TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 7. TBM (Tool Box Meeting) 점검 기록 테이블 (tbm_records)
--    현장 감독관이 작업 개시 전 안전 점검 항목 체크.
--    TBM 완료 시 work_orders.status = 'in_progress'로 전환.
-- ============================================================
CREATE TABLE tbm_records (
    id                      SERIAL PRIMARY KEY,
    work_order_id           INTEGER NOT NULL REFERENCES work_orders(id),
    supervisor_id           INTEGER NOT NULL REFERENCES users(id),

    -- 안전 점검 체크리스트 항목
    check_ppe               BOOLEAN DEFAULT FALSE,  -- 개인보호장비(PPE) 착용 확인
    check_health            BOOLEAN DEFAULT FALSE,  -- 작업자 건강 상태 및 음주 여부 확인
    check_env               BOOLEAN DEFAULT FALSE,  -- 현장 환경(가스, 환기, 조명 등) 상태 점검
    check_toolbox           BOOLEAN DEFAULT FALSE,  -- 공구/장비 사전 점검
    check_hazard_identified BOOLEAN DEFAULT FALSE,  -- 오늘 작업의 핵심 위험 요소 집중 주지
    check_emergency_plan    BOOLEAN DEFAULT FALSE,  -- 비상시 대응 계획 및 대피로 숙지
    check_permit            BOOLEAN DEFAULT FALSE,  -- 작업허가서 확인
    special_notes           TEXT,                   -- 특이사항 및 추가 지시사항
    worker_count_confirmed  INTEGER,                -- 최종 확인된 실투입 작업 인원 수

    created_at              TIMESTAMPTZ DEFAULT NOW()
);


-- ============================================================
-- 인덱스 (조회 성능 최적화)
-- ============================================================
CREATE INDEX idx_work_orders_status     ON work_orders(status);
CREATE INDEX idx_work_orders_date       ON work_orders(scheduled_date);
CREATE INDEX idx_work_orders_sub_id     ON work_orders(subcontractor_id);
CREATE INDEX idx_work_orders_dept       ON work_orders(department_id);
CREATE INDEX idx_workers_work_order     ON workers(work_order_id);
CREATE INDEX idx_gate_records_order     ON gate_records(work_order_id);
CREATE INDEX idx_tbm_records_order      ON tbm_records(work_order_id);


-- ============================================================
-- 초기 데이터 (Seed Data) - 개발/테스트용
-- ============================================================

-- 부서
INSERT INTO departments (name) VALUES
    ('정비팀'),
    ('운영팀'),
    ('안전관리팀');

-- 사용자 (비밀번호는 모두 'password123' 을 bcrypt 해시한 값)
-- 실제 운영 시 애플리케이션 관리자 화면 또는 별도 스크립트로 생성
INSERT INTO users (username, password_hash, name, role, department_id, company_name) VALUES
    ('admin01',  '$2b$10$KmBkO5yCn5dJhkpC7dRrNOOTt0hc0YwqWkhT3rmvDimPdVMB58D5m', '김관리', 'admin',           1, NULL),
    ('super01',  '$2b$10$KmBkO5yCn5dJhkpC7dRrNOOTt0hc0YwqWkhT3rmvDimPdVMB58D5m', '이감독', 'supervisor',      1, NULL),
    ('sub01',    '$2b$10$KmBkO5yCn5dJhkpC7dRrNOOTt0hc0YwqWkhT3rmvDimPdVMB58D5m', '박담당', 'subcontractor',   NULL, '(주)안전건설'),
    ('gate01',   '$2b$10$KmBkO5yCn5dJhkpC7dRrNOOTt0hc0YwqWkhT3rmvDimPdVMB58D5m', '최경비', 'gate',            NULL, NULL);

