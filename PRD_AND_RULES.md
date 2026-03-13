# 📄 발전소 작업자 안전 및 실시간 모니터링 시스템 (Power Plant Safety Monitoring System)
**버전:** 2.0 (On-Premise MVP)

## 1. 프로젝트 개요 (Project Overview)
* **목표:** 발전소 내 외주 하청업체 작업자들의 안전사고 예방 및 작업 투명성 확보. 작업 의뢰부터 출입, 현장 안전 점검(TBM), 실시간 진행 상황 모니터링, 종료 보고까지의 전 과정을 시스템화.
* **운영 환경 (중요 제약사항):** 발전소 내부 폐쇄망 (Intranet). **외부 인터넷 접속이 불가능한 환경**에서 구동되어야 함. 따라서 클라우드 서비스(Firebase, AWS, Supabase 등) 및 외부 API 사용을 엄격히 금지함.

## 2. 기술 스택 (Tech Stack)
* **Frontend:** React (Vite 추천) / React-Router-Dom
* **Backend:** Node.js / Express.js
* **Database:** PostgreSQL
* **Real-time Communication:** Socket.io (실시간 대시보드 상태 동기화용)
* **Authentication:** JWT (JSON Web Token) 기반 자체 로그인 시스템 (Bcrypt 암호화)

## 3. 핵심 사용자 및 권한 (User Roles)
1. **관리자 (Admin - 최고/중간 관리자):** 소속 부서 하위의 모든 작업 현황 대시보드 실시간 모니터링.
2. **현장 감독관 (Supervisor - 발전소 직원):** 현장 TBM 결과 입력, 작업 개시/종료 통제.
3. **업체 담당자 (Subcontractor):** 투입 인력(안전교육 이수 여부 등), 장비, 자재 사전 등록.
4. **출입 관리자 (Gate Security):** 사전 등록 데이터 기반 출입 통제 및 상태 승인.

## 4. 핵심 기능 요구사항 (Key Features for MVP)
1. **인증 및 권한 통제:** 권한(Role)에 따른 라우팅 및 메뉴 접근 제어.
2. **작업 사전 등록:** 하청업체의 데이터(인원/장비) 입력 및 PostgreSQL DB 저장.
3. **출입 관리:** 정문 통제소에서의 출입 일치 여부 확인 및 승인 처리.
4. **TBM 및 현장 통제:** 감독관의 TBM 체크리스트 등록 후 '작업 중' 상태 전환.
5. **실시간 모니터링 대시보드:** Socket.io를 활용하여 현장 상태 변경 시 관리자 웹 화면의 프로그레스 바 및 상태 텍스트가 새로고침 없이 즉각 동기화됨.

---

# 🤖 AI Agent Rules & Instructions (Antigravity 필독 지침)

이 문서를 읽고 있는 AI Agent는 다음 규칙을 엄격하게 준수하여 개발을 진행할 것.

### Rule 1: 제약 사항 준수 (Strict Environment Constraints)
* 타겟 환경은 **완벽한 폐쇄망(Offline/Intranet)**이다.
* 외부 CDN 링크, 클라우드 DB, 서드파티 인증 서비스(OAuth 등)를 절대 코드에 포함하지 말 것. 모든 패키지는 로컬(npm)에 설치되어야 하며, 자산(이미지, 폰트 등)은 로컬에 호스팅해야 한다.

### Rule 2: 리뷰 기반 개발 (Review-Driven Development)
* 사용자는 시스템 아키텍처를 총괄하지만, 코드를 직접 수정하지 않는 환경이다.
* **절대 한 번에 전체 프로젝트를 작성하지 말 것.**
* 코드를 작성하거나 수정하기 전에, 반드시 **"다음 단계로 OOO 작업을 진행할 계획입니다. 승인하시겠습니까?"**라고 사용자에게 계획을 먼저 보고하고 승인(Approve)을 받을 것.

### Rule 3: 단계별 개발 프로세스 (Step-by-Step Execution)
작업은 다음 순서를 엄격히 따르며, 한 단계가 완전히 테스트되고 사용자의 승인이 떨어진 후에 다음 단계로 넘어갈 것.

* **Step 1:** 프로젝트 디렉토리 뼈대 생성 (Frontend / Backend 분리).
* **Step 2:** PostgreSQL 데이터베이스 스키마(테이블) 설계 및 테이블 생성 스크립트 작성. (사용자에게 로컬 PostgreSQL에 DB를 세팅할 수 있는 가이드 제공).
* **Step 3:** Backend (Node.js) 기본 서버 구축 및 DB 연결 세팅.
* **Step 4:** JWT 기반 사용자 인증(로그인/회원가입) API 및 Frontend UI 연동.
* **Step 5:** 작업 사전 등록 및 출입 관리 API & UI 개발.
* **Step 6:** TBM 점검 및 Socket.io를 활용한 실시간 대시보드(Real-time Dashboard) 연동.

### Rule 4: 명확한 소통과 가이드 (Clear Communication)
* 사용자가 터미널에 직접 입력해야 하는 명령어(예: `npm install`, PostgreSQL 구동 명령어 등)가 있다면, 코드 블록을 사용해 명확하고 친절하게 안내할 것.
* 오류 발생 시 스스로 로그를 분석하고, 수정 계획을 사용자에게 알린 뒤 조치할 것.