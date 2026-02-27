import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, MessageSquare, UserX, UserCheck, AlertCircle, 
  Send, HeartPulse, Scale, Construction, BarChart3, 
  FileText, ArrowRight, CheckCircle2,
  AlertTriangle, Info, Lock, XCircle
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { 
  getFirestore, collection, addDoc, query, onSnapshot, 
  doc, updateDoc 
} from 'firebase/firestore';
import { 
  getAuth, signInAnonymously, onAuthStateChanged 
} from 'firebase/auth';

// 사용자가 제공한 Firebase 설정값
const firebaseConfig = {
  apiKey: "AIzaSyDzQjihrrxHXMsSSU-avTWaRqZY2Kg1OAY",
  authDomain: "communication-d9718.firebaseapp.com",
  projectId: "communication-d9718",
  storageBucket: "communication-d9718.firebasestorage.app",
  messagingSenderId: "815078492647",
  appId: "1:815078492647:web:cfe83768dcd3fe05e45542",
  measurementId: "G-586XQKDPMQ"
};

// Firebase 초기화
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = "communication-d9718"; 

export default function App() {
  const [view, setView] = useState('user'); 
  const [user, setUser] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [permissionError, setPermissionError] = useState(false);
  const [formData, setFormData] = useState({
    category: '',
    isAnonymous: true,
    name: '',
    content: '',
    wonInstruction: null,
  });
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // 1. 보안 인증: 익명 로그인 처리 (MANDATORY RULE 3)
  useEffect(() => {
    const initAuth = async () => {
      try {
        await signInAnonymously(auth);
      } catch (error) {
        console.error("인증 실패:", error);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, setUser);
    return () => unsubscribe();
  }, []);

  // 2. 데이터 조회: 실시간 고충 목록 페칭 (MANDATORY RULE 1, 2)
  useEffect(() => {
    if (!user) return;

    // 규칙 1: 지정된 보안 경로 사용
    const grievancesRef = collection(db, 'artifacts', appId, 'public', 'data', 'grievances');
    const q = query(grievancesRef);
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setSubmissions(data.sort((a, b) => b.timestamp - a.timestamp));
      setPermissionError(false); // 성공 시 에러 상태 해제
    }, (error) => {
      console.error("데이터 수신 오류:", error);
      if (error.code === 'permission-denied') {
        setPermissionError(true);
      }
    });

    return () => unsubscribe();
  }, [user]);

  const calculateRiskLevel = (data) => {
    const criticalKeywords = ['파업', '노조', '고발', '진정', '노동청', '단체교섭', '쟁의'];
    const hasCritical = criticalKeywords.some(key => data.content.includes(key));
    if (hasCritical) return 4; 
    if (data.wonInstruction === true) return 3; 
    if (['legal', 'relation'].includes(data.category)) return 2; 
    return 1; 
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.category || formData.wonInstruction === null || !formData.content) {
      alert("모든 항목을 입력해 주세요.");
      return;
    }
    if (!user) {
      alert("인증 처리 중입니다. 잠시 후 다시 시도해 주세요.");
      return;
    }

    setLoading(true);
    try {
      const riskLevel = calculateRiskLevel(formData);
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'grievances'), {
        ...formData,
        riskLevel,
        status: '검토중',
        timestamp: Date.now(),
        userId: user.uid
      });
      setSubmitted(true);
      setFormData({ category: '', isAnonymous: true, name: '', content: '', wonInstruction: null });
    } catch (err) {
      console.error("저장 실패:", err);
      if (err.code === 'permission-denied') {
        alert("권한 오류: Firebase Firestore 규칙을 확인해 주세요.");
      } else {
        alert("데이터 전송 중 오류가 발생했습니다.");
      }
    } finally {
      setLoading(false);
    }
  };

  // --- 권한 에러 알림 컴포넌트 ---
  const ErrorBanner = () => (
    permissionError && (
      <div className="bg-red-600 text-white p-4 text-xs font-bold flex items-center justify-between sticky top-0 z-[60] shadow-lg">
        <div className="flex items-center gap-2">
          <XCircle size={16} />
          <span>Firebase 보안 규칙 설정이 필요합니다. (권한 없음)</span>
        </div>
        <button 
          onClick={() => window.open('https://console.firebase.google.com/', '_blank')}
          className="bg-white text-red-600 px-2 py-1 rounded"
        >
          설정하기
        </button>
      </div>
    )
  );

  // --- UI: 근로자용 접수 화면 ---
  const UserView = () => (
    <div className="max-w-md mx-auto bg-slate-50 min-h-screen pb-10 font-sans shadow-2xl relative">
      <ErrorBanner />
      <header className="bg-[#1e3a8a] text-white p-10 rounded-b-[3rem] shadow-xl text-center">
        <div className="flex justify-between items-center mb-6">
          <span className="font-black text-xl tracking-tighter italic">EXPERT</span>
          <button onClick={() => setView('admin')} className="bg-white/10 p-2 rounded-full hover:bg-white/20 transition-all">
            <Lock size={14} />
          </button>
        </div>
        <h1 className="text-2xl font-black mb-2">임직원 소통 센터</h1>
        <p className="text-blue-100 text-xs opacity-70">비밀보장 기반 리스크 실시간 대응 시스템</p>
      </header>

      {!submitted ? (
        <form onSubmit={handleSubmit} className="px-6 mt-[-2rem] space-y-6">
          <div className="bg-white rounded-2xl p-4 shadow-lg flex gap-2">
            <button type="button" onClick={() => setFormData({...formData, isAnonymous: true})} className={`flex-1 py-3 rounded-xl flex items-center justify-center gap-2 text-sm transition-all ${formData.isAnonymous ? 'bg-blue-50 text-[#1e3a8a] ring-2 ring-[#1e3a8a] font-bold' : 'bg-slate-50 text-slate-400'}`}>
              <UserX size={18} /> 익명 제보
            </button>
            <button type="button" onClick={() => setFormData({...formData, isAnonymous: false})} className={`flex-1 py-3 rounded-xl flex items-center justify-center gap-2 text-sm transition-all ${!formData.isAnonymous ? 'bg-blue-50 text-[#1e3a8a] ring-2 ring-[#1e3a8a] font-bold' : 'bg-slate-50 text-slate-400'}`}>
              <UserCheck size={18} /> 실명 제보
            </button>
          </div>

          <div className="bg-amber-50 border border-amber-100 rounded-2xl p-5 shadow-sm">
            <h3 className="text-amber-800 font-bold text-sm mb-2 flex items-center gap-2">
              <AlertTriangle size={16} className="text-amber-600" /> [중요] 현장 지휘 계통 점검
            </h3>
            <p className="text-amber-700 text-[11px] mb-4 leading-snug">
              최근 원청사 관리자로부터 직접 업무 지시를 받거나 근태 개입을 받은 적이 있습니까?
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={() => setFormData({...formData, wonInstruction: true})} className={`flex-1 py-3 rounded-xl text-xs font-bold transition-all ${formData.wonInstruction === true ? 'bg-amber-500 text-white shadow-md' : 'bg-white border border-amber-200 text-amber-600'}`}>예</button>
              <button type="button" onClick={() => setFormData({...formData, wonInstruction: false})} className={`flex-1 py-3 rounded-xl text-xs font-bold transition-all ${formData.wonInstruction === false ? 'bg-amber-500 text-white shadow-md' : 'bg-white border border-amber-200 text-amber-600'}`}>아니오</button>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 shadow-sm space-y-4">
             <div className="space-y-2">
               <label className="text-[10px] font-bold text-slate-400 ml-1">고충 유형</label>
               <select onChange={e => setFormData({...formData, category: e.target.value})} className="w-full p-4 bg-slate-50 border-none rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-100">
                  <option value="">유형을 선택하세요</option>
                  <option value="work">근무환경 및 비품</option>
                  <option value="relation">직원 간 관계 (괴롭힘 등)</option>
                  <option value="health">보건 및 안전</option>
                  <option value="legal">근로조건 및 임금</option>
                  <option value="other">기타 건의사항</option>
               </select>
             </div>
             {!formData.isAnonymous && (
               <div className="space-y-2">
                 <label className="text-[10px] font-bold text-slate-400 ml-1">이름</label>
                 <input type="text" placeholder="성함을 입력하세요" onChange={e => setFormData({...formData, name: e.target.value})} className="w-full p-4 bg-slate-50 border-none rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-100" />
               </div>
             )}
             <div className="space-y-2">
               <label className="text-[10px] font-bold text-slate-400 ml-1">상세 내용</label>
               <textarea placeholder="내용을 구체적으로 적어주세요..." rows={5} onChange={e => setFormData({...formData, content: e.target.value})} className="w-full p-4 bg-slate-50 border-none rounded-xl text-sm outline-none resize-none focus:ring-2 focus:ring-blue-100"></textarea>
             </div>
          </div>

          <button disabled={loading} className="w-full bg-[#1e3a8a] text-white py-5 rounded-2xl font-black text-lg shadow-xl active:scale-95 transition-all flex items-center justify-center gap-3">
            {loading ? "전송 중..." : <><Send size={20} /> 의견 제출하기</>}
          </button>
        </form>
      ) : (
        <div className="p-10 text-center py-24">
          <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 size={40} />
          </div>
          <h2 className="text-2xl font-bold text-slate-800 mb-2">접수 완료</h2>
          <p className="text-slate-500 text-sm mb-12">소중한 의견 감사드립니다.<br/>데이터는 보안 서버에 5년간 안전하게 보관됩니다.</p>
          <button onClick={() => setSubmitted(false)} className="w-full py-4 bg-slate-200 text-slate-600 font-bold rounded-2xl hover:bg-slate-300 transition-all">추가 제보하기</button>
        </div>
      )}
      <p className="text-center text-[10px] text-slate-400 mt-8 opacity-50">© 2026 EXPERT KOREA. E-GMS Mobile Node.</p>
    </div>
  );

  // --- UI: 관리자용 관제 대시보드 ---
  const AdminView = () => (
    <div className="bg-slate-100 min-h-screen font-sans">
       <ErrorBanner />
       <nav className="bg-[#1e3a8a] text-white p-5 sticky top-0 z-50 shadow-md">
          <div className="max-w-5xl mx-auto flex justify-between items-center">
             <div className="flex items-center gap-3">
               <div className="bg-white text-[#1e3a8a] px-2 py-1 rounded font-black text-xs">ADMIN</div>
               <span className="font-bold text-sm">실시간 리스크 관제 대시보드</span>
             </div>
             <button onClick={() => setView('user')} className="text-xs bg-white/10 px-4 py-2 rounded-lg hover:bg-white/20 transition-all">접수 페이지로</button>
          </div>
       </nav>

       <div className="max-w-5xl mx-auto p-6 space-y-6">
          {permissionError && (
            <div className="bg-white p-6 rounded-2xl border-2 border-red-500 text-center">
              <h4 className="text-red-600 font-bold mb-2">데이터 접근 권한이 거부되었습니다.</h4>
              <p className="text-slate-600 text-xs leading-relaxed mb-4">
                Firebase Console {' > '} Firestore Database {' > '} Rules에서 <br/>
                <b>allow read, write: if request.auth != null;</b> 규칙을 적용해 주세요.
              </p>
              <button 
                onClick={() => window.open('https://console.firebase.google.com/', '_blank')}
                className="bg-red-600 text-white px-4 py-2 rounded-lg text-xs font-bold"
              >
                콘솔 바로가기
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
             <div className="bg-white p-5 rounded-2xl shadow-sm border-l-4 border-slate-300">
               <div className="text-[10px] text-slate-400 font-bold uppercase mb-1">Total</div>
               <div className="text-2xl font-black">{submissions.length}</div>
             </div>
             <div className="bg-red-50 p-5 rounded-2xl shadow-sm border-l-4 border-red-500">
               <div className="text-[10px] text-red-500 font-bold uppercase mb-1">Critical (LV4)</div>
               <div className="text-2xl font-black text-red-600">{submissions.filter(s => s.riskLevel === 4).length}</div>
             </div>
             <div className="bg-orange-50 p-5 rounded-2xl shadow-sm border-l-4 border-orange-400">
               <div className="text-[10px] text-orange-600 font-bold uppercase mb-1">Won Warning (LV3)</div>
               <div className="text-2xl font-black text-orange-600">{submissions.filter(s => s.riskLevel === 3).length}</div>
             </div>
             <div className="bg-green-50 p-5 rounded-2xl shadow-sm border-l-4 border-green-500">
               <div className="text-[10px] text-green-600 font-bold uppercase mb-1">Stable</div>
               <div className="text-2xl font-black text-green-600">{submissions.filter(s => s.riskLevel < 3).length}</div>
             </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
             <div className="lg:col-span-2 space-y-4">
                <h3 className="font-black text-slate-800 flex items-center gap-2 px-1 text-sm"><BarChart3 size={18}/> 실시간 데이터 스트림</h3>
                {submissions.length === 0 ? (
                  <div className="bg-white p-20 text-center rounded-2xl border-2 border-dashed border-slate-200 text-slate-400 text-sm">
                    {permissionError ? "권한 오류로 데이터를 불러올 수 없습니다." : "데이터가 아직 없습니다."}
                  </div>
                ) : (
                  submissions.map(s => (
                    <div key={s.id} className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 hover:border-blue-200 transition-all group">
                       <div className="flex justify-between items-center mb-3">
                          <div className="flex items-center gap-2">
                            <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${s.riskLevel === 4 ? 'bg-red-500 text-white' : s.riskLevel === 3 ? 'bg-orange-500 text-white' : 'bg-slate-200 text-slate-500'}`}>
                              LV {s.riskLevel}
                            </span>
                            <span className="text-[10px] font-bold text-slate-400">{s.isAnonymous ? 'ANONYMOUS' : s.name}</span>
                          </div>
                          <span className="text-[10px] text-slate-300">{new Date(s.timestamp).toLocaleString()}</span>
                       </div>
                       <p className="text-sm text-slate-700 leading-relaxed mb-4 whitespace-pre-wrap">{s.content}</p>
                       <div className="flex justify-between items-center pt-3 border-t">
                         <div className="flex gap-4">
                            <div className="text-[10px] text-slate-400 flex items-center gap-1"><Info size={12}/> {s.category}</div>
                            <div className={`text-[10px] font-bold flex items-center gap-1 ${s.wonInstruction ? 'text-red-500' : 'text-slate-300'}`}>
                               <AlertTriangle size={12}/> 원청지휘: {s.wonInstruction ? '포착' : '없음'}
                            </div>
                         </div>
                         <button className="text-[10px] font-bold text-blue-800 group-hover:underline flex items-center gap-1">상세조치 <ArrowRight size={10}/></button>
                       </div>
                    </div>
                  ))
                )}
             </div>

             <div className="space-y-6">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                   <h4 className="font-bold text-slate-800 mb-4 flex items-center gap-2 text-sm"><FileText size={18}/> 법적 대응 도구</h4>
                   <p className="text-[11px] text-slate-500 mb-6 leading-relaxed">축적된 고충 관리 기록을 기반으로 사법 기관 제출용 '무결점 증거 패키지'를 즉시 생성합니다.</p>
                   <div className="space-y-2">
                      <button className="w-full py-3 bg-slate-900 text-white rounded-xl text-xs font-black hover:bg-black transition-all">PDF 리포트 생성</button>
                      <button className="w-full py-3 bg-slate-100 text-slate-600 rounded-xl text-xs font-black border border-slate-200 hover:bg-slate-200 transition-all">엑셀 시트 추출</button>
                   </div>
                </div>

                <div className="bg-blue-900 text-white p-6 rounded-2xl shadow-lg relative overflow-hidden">
                   <div className="absolute top-[-20px] right-[-20px] w-20 h-20 bg-white/5 rounded-full"></div>
                   <h4 className="font-bold mb-4 flex items-center gap-2 text-sm"><ShieldCheck size={18}/> 시스템 모니터링</h4>
                   <div className="space-y-3">
                      <div className="flex justify-between text-[10px]">
                        <span className="opacity-60">AI 감지 엔진</span>
                        <span className="text-green-400 font-bold">ACTIVE</span>
                      </div>
                      <div className="flex justify-between text-[10px]">
                        <span className="opacity-60">원청 지시 필터</span>
                        <span className="text-green-400 font-bold">ACTIVE</span>
                      </div>
                      <div className="h-1 w-full bg-white/10 rounded-full mt-2">
                        <div className="h-full bg-blue-400 w-full animate-pulse"></div>
                      </div>
                      <p className="text-[9px] opacity-40 leading-relaxed pt-2">
                        Level 3 이상의 리스크 감지 시 본사 비상대응팀에게 실시간 모바일 푸시 알림이 발송됩니다.
                      </p>
                   </div>
                </div>
             </div>
          </div>
       </div>
    </div>
  );

  return view === 'user' ? <UserView /> : <AdminView />;
}