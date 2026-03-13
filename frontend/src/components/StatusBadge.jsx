const STATUS_CONFIG = {
    pending: { label: '등록 완료', color: 'status-pending' },
    supervisor_approved: { label: '감독관 승인', color: 'status-supervisor-approved' },
    approved: { label: '최종 승인', color: 'status-approved' },
    rejected: { label: '반려', color: 'status-rejected' },
    in_progress: { label: '작업 중', color: 'status-progress' },
    completed: { label: '작업 완료', color: 'status-completed' },
};

export default function StatusBadge({ status }) {
    const cfg = STATUS_CONFIG[status] || { label: status, color: '' };
    return <span className={`status-badge ${cfg.color}`}>{cfg.label}</span>;
}
