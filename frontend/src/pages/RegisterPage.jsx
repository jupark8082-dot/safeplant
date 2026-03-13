import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { Plus, Trash2, Users, Wrench, ClipboardList, CheckCircle2 } from 'lucide-react';

const emptyWorker = () => ({ name: '', birth_date: '', phone: '', safety_training_date: '' });
const emptyEquip = () => ({ name: '', model: '', quantity: 1, note: '' });

export default function RegisterPage() {
    const navigate = useNavigate();
    const [step, setStep] = useState(1); // 1=기본정보, 2=인력/장비, 3=완료
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [createdId, setCreatedId] = useState(null);

    const [form, setForm] = useState({
        title: '', description: '', location: '', scheduled_date: '',
    });
    const [workers, setWorkers] = useState([emptyWorker()]);
    const [equipments, setEquipments] = useState([emptyEquip()]);

    const handleFormChange = (e) => {
        setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
    };

    const handleWorkerChange = (idx, e) => {
        setWorkers((p) => p.map((w, i) => i === idx ? { ...w, [e.target.name]: e.target.value } : w));
    };
    const handleEquipChange = (idx, e) => {
        setEquipments((p) => p.map((eq, i) => i === idx ? { ...eq, [e.target.name]: e.target.value } : eq));
    };

    const handleSubmit = async () => {
        setError('');
        setSubmitting(true);
        try {
            const validWorkers = workers.filter((w) => w.name.trim());
            const validEquips = equipments.filter((e) => e.name.trim());
            const res = await api.post('/work-orders', {
                ...form,
                workers: validWorkers,
                equipments: validEquips,
            });
            setCreatedId(res.data.data.id);
            setStep(3);
        } catch (err) {
            setError(err.response?.data?.message || '등록 중 오류가 발생했습니다.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="page">
            <div className="page-header">
                <div>
                    <h1 className="page-title"><ClipboardList size={22} /> 작업 사전 등록</h1>
                    <p className="page-sub">작업 투입 인원, 장비를 사전에 등록합니다.</p>
                </div>
            </div>

            {/* 스텝 인디케이터 */}
            <div className="step-indicator">
                {['기본 정보', '인력 / 장비', '등록 완료'].map((label, i) => (
                    <div key={i} className={`step-item ${step === i + 1 ? 'active' : step > i + 1 ? 'done' : ''}`}>
                        <div className="step-circle">{step > i + 1 ? '✓' : i + 1}</div>
                        <span>{label}</span>
                    </div>
                ))}
            </div>

            {/* Step 1: 기본 정보 */}
            {step === 1 && (
                <div className="form-card">
                    <div className="form-grid">
                        <div className="form-group full">
                            <label>작업명 *</label>
                            <input name="title" value={form.title} onChange={handleFormChange} placeholder="예: 3호기 터빈 정기 점검" required />
                        </div>
                        <div className="form-group">
                            <label>작업 위치</label>
                            <input name="location" value={form.location} onChange={handleFormChange} placeholder="예: 3호기 터빈실" />
                        </div>
                        <div className="form-group">
                            <label>작업 예정일 *</label>
                            <input name="scheduled_date" type="date" value={form.scheduled_date} onChange={handleFormChange} required />
                        </div>
                        <div className="form-group full">
                            <label>작업 내용 설명</label>
                            <textarea name="description" value={form.description} onChange={handleFormChange}
                                placeholder="작업의 상세 내용을 입력하세요." rows={4} />
                        </div>
                    </div>
                    <div className="form-actions">
                        <button className="btn-primary"
                            onClick={() => { if (!form.title || !form.scheduled_date) { setError('작업명과 예정일을 입력하세요.'); return; } setError(''); setStep(2); }}>
                            다음 단계 →
                        </button>
                        {error && <p className="form-error">{error}</p>}
                    </div>
                </div>
            )}

            {/* Step 2: 인력 + 장비 */}
            {step === 2 && (
                <div className="form-card">
                    {/* 작업자 */}
                    <div className="section-header">
                        <h3><Users size={16} /> 투입 작업자</h3>
                        <button className="icon-btn-sm" onClick={() => setWorkers((p) => [...p, emptyWorker()])}>
                            <Plus size={14} /> 추가
                        </button>
                    </div>
                    <div className="worker-form-list">
                        {workers.map((w, idx) => (
                            <div key={idx} className="subform-row">
                                <div className="form-grid tight">
                                    <div className="form-group">
                                        <label>이름 *</label>
                                        <input name="name" value={w.name} onChange={(e) => handleWorkerChange(idx, e)} placeholder="홍길동" />
                                    </div>
                                    <div className="form-group">
                                        <label>생년월일</label>
                                        <input name="birth_date" type="date" value={w.birth_date} onChange={(e) => handleWorkerChange(idx, e)} />
                                    </div>
                                    <div className="form-group">
                                        <label>연락처</label>
                                        <input name="phone" value={w.phone} onChange={(e) => handleWorkerChange(idx, e)} placeholder="010-0000-0000" />
                                    </div>
                                    <div className="form-group">
                                        <label>안전교육 이수일</label>
                                        <input name="safety_training_date" type="date" value={w.safety_training_date} onChange={(e) => handleWorkerChange(idx, e)} />
                                    </div>
                                </div>
                                {workers.length > 1 && (
                                    <button className="remove-btn" onClick={() => setWorkers((p) => p.filter((_, i) => i !== idx))}>
                                        <Trash2 size={14} />
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>

                    <div className="section-divider" />

                    {/* 장비 */}
                    <div className="section-header">
                        <h3><Wrench size={16} /> 반입 장비 / 자재</h3>
                        <button className="icon-btn-sm" onClick={() => setEquipments((p) => [...p, emptyEquip()])}>
                            <Plus size={14} /> 추가
                        </button>
                    </div>
                    <div className="worker-form-list">
                        {equipments.map((eq, idx) => (
                            <div key={idx} className="subform-row">
                                <div className="form-grid tight">
                                    <div className="form-group">
                                        <label>장비명 *</label>
                                        <input name="name" value={eq.name} onChange={(e) => handleEquipChange(idx, e)} placeholder="전동드릴" />
                                    </div>
                                    <div className="form-group">
                                        <label>모델명</label>
                                        <input name="model" value={eq.model} onChange={(e) => handleEquipChange(idx, e)} placeholder="Bosch GSB18V" />
                                    </div>
                                    <div className="form-group">
                                        <label>수량</label>
                                        <input name="quantity" type="number" min="1" value={eq.quantity} onChange={(e) => handleEquipChange(idx, e)} />
                                    </div>
                                    <div className="form-group">
                                        <label>특이사항</label>
                                        <input name="note" value={eq.note} onChange={(e) => handleEquipChange(idx, e)} placeholder="최대 20m 작업 가능" />
                                    </div>
                                </div>
                                {equipments.length > 1 && (
                                    <button className="remove-btn" onClick={() => setEquipments((p) => p.filter((_, i) => i !== idx))}>
                                        <Trash2 size={14} />
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>

                    {error && <p className="form-error" style={{ marginTop: 12 }}>{error}</p>}
                    <div className="form-actions">
                        <button className="btn-secondary" onClick={() => setStep(1)}>← 이전</button>
                        <button className="btn-primary" onClick={handleSubmit} disabled={submitting}>
                            {submitting ? '등록 중...' : '작업 등록 완료'}
                        </button>
                    </div>
                </div>
            )}

            {/* Step 3: 완료 */}
            {step === 3 && (
                <div className="form-card success-card">
                    <CheckCircle2 size={56} color="var(--green)" />
                    <h2>작업이 성공적으로 등록되었습니다!</h2>
                    <p>출입 관리자의 승인 후 현장 출입이 가능합니다.</p>
                    <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>등록 번호: #{createdId}</p>
                    <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                        <button className="btn-secondary" onClick={() => navigate('/work-orders')}>작업 목록 보기</button>
                        <button className="btn-primary" onClick={() => { setStep(1); setForm({ title: '', description: '', location: '', scheduled_date: '' }); setWorkers([emptyWorker()]); setEquipments([emptyEquip()]); }}>
                            새 작업 등록
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
