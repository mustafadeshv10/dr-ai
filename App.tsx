
import React, { useState, useCallback, FormEvent } from 'react';
import { GoogleGenAI, Type } from '@google/genai';
import type { UserData, AnalysisResult, AppState, Symptom } from './types';
import { SYMPTOMS } from './constants';
import Orb from './components/Orb';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>('LANDING');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [initialSymptoms, setInitialSymptoms] = useState<string>('');
  const [userData, setUserData] = useState<UserData>({
    age: '',
    chronicConditions: '',
    medications: '',
    duration: '',
    painLevel: 5,
    otherSymptoms: [],
  });
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);

  const handleInitialSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (initialSymptoms.trim()) {
      setAppState('QUESTIONS');
    }
  };

  const handleUserDataChange = (
    field: keyof UserData,
    value: string | number | Symptom[]
  ) => {
    setUserData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSymptomToggle = (symptom: Symptom) => {
    const newSymptoms = userData.otherSymptoms.includes(symptom)
      ? userData.otherSymptoms.filter((s) => s !== symptom)
      : [...userData.otherSymptoms, symptom];
    handleUserDataChange('otherSymptoms', newSymptoms);
  };
  
  const getHealthGuidance = useCallback(async (symptoms: string, userDetails: UserData) => {
    setIsLoading(true);
    setError(null);
    setAppState('ANALYSIS');

    try {
      if (!process.env.API_KEY) {
        throw new Error("API key not found. Please set the API_KEY environment variable.");
      }
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      const prompt = `
        أنت مساعد صحي ذكي اسمك DR.AI. مهمتك هي تقديم معلومات صحية عامة وآمنة.
        يجب عليك ألا تقدم تشخيصًا طبيًا أو تصف أدوية محددة.
        بناءً على مدخلات المستخدم، قم بما يلي:
        1.  قدم قائمة بالأسباب المحتملة للأعراض بطريقة غير مقلقة.
        2.  قدم نصائح عامة وآمنة للعناية الذاتية (مثل الراحة، شرب السوائل).
        3.  وضح متى يكون من المهم زيارة طبيب حقيقي.
        4.  اذكر فئات الأدوية التي قد يستخدمها الأطباء لهذه الأعراض، مع التأكيد على ضرورة استشارة الطبيب أولاً.
        5.  يجب أن تكون إجابتك باللغة العربية.
        
        بيانات المستخدم:
        - الأعراض الأولية: ${symptoms}
        - العمر: ${userDetails.age}
        - الأمراض المزمنة: ${userDetails.chronicConditions || 'لا يوجد'}
        - الأدوية الحالية: ${userDetails.medications || 'لا يوجد'}
        - مدة الأعراض: ${userDetails.duration}
        - مستوى الألم: ${userDetails.painLevel}/10
        - أعراض إضافية: ${userDetails.otherSymptoms.join(', ') || 'لا يوجد'}
      `;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              greeting: { type: Type.STRING },
              possibleCauses: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: { name: { type: Type.STRING }, description: { type: Type.STRING } },
                },
              },
              safeAdvice: { type: Type.ARRAY, items: { type: Type.STRING } },
              whenToSeeDoctor: { type: Type.ARRAY, items: { type: Type.STRING } },
              medicationCategories: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: { category: { type: Type.STRING }, description: { type: Type.STRING } },
                },
              },
              disclaimer: { type: Type.STRING },
            },
          },
        },
      });

      const resultText = response.text.trim();
      const resultJson = JSON.parse(resultText) as AnalysisResult;
      setAnalysisResult(resultJson);
      setAppState('RESULTS');
    } catch (err) {
      console.error(err);
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
      setError(`عذرًا، حدث خطأ أثناء التحليل. يرجى المحاولة مرة أخرى. الخطأ: ${errorMessage}`);
      setAppState('QUESTIONS');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleAnalysisSubmit = (e: FormEvent) => {
    e.preventDefault();
    getHealthGuidance(initialSymptoms, userData);
  };
  
  const startOver = () => {
    setAppState('LANDING');
    setInitialSymptoms('');
    setUserData({
      age: '',
      chronicConditions: '',
      medications: '',
      duration: '',
      painLevel: 5,
      otherSymptoms: [],
    });
    setAnalysisResult(null);
    setError(null);
  };

  const renderContent = () => {
    switch (appState) {
      case 'LANDING':
        return (
          <div className="text-center fade-in">
            <h1 className="text-5xl md:text-7xl font-bold text-cyan-300 mb-2" style={{ textShadow: '0 0 10px #00c6ff' }}>DR.AI</h1>
            <p className="text-lg md:text-xl text-cyan-100 mb-8">مساعدك الصحي الذكي</p>
            <Orb status="idle" />
            <form onSubmit={handleInitialSubmit} className="mt-12 max-w-2xl mx-auto">
              <label htmlFor="symptoms" className="text-xl text-cyan-200 mb-4 block">أهلاً بك، كيف تشعر اليوم؟</label>
              <textarea
                id="symptoms"
                value={initialSymptoms}
                onChange={(e) => setInitialSymptoms(e.target.value)}
                className="w-full holographic-textarea p-4 rounded-lg text-lg focus:outline-none focus:ring-2 focus:ring-cyan-400"
                placeholder="مثال: أشعر بصداع ودوار وبعض التعب..."
                rows={3}
              />
              <button type="submit" disabled={!initialSymptoms.trim()} className="holographic-btn mt-6 px-10 py-3 rounded-lg text-lg font-semibold disabled:opacity-50 disabled:cursor-not-allowed">
                ابدأ التحليل
              </button>
            </form>
          </div>
        );

      case 'QUESTIONS':
        return (
          <div className="w-full max-w-4xl mx-auto fade-in">
            <h2 className="text-3xl font-bold text-center text-cyan-300 mb-6">فهمت، أحتاج بعض التفاصيل الإضافية لأكوّن صورة أوضح.</h2>
            {error && <p className="text-red-400 bg-red-900/50 p-3 rounded-lg text-center mb-4">{error}</p>}
            <form onSubmit={handleAnalysisSubmit} className="holographic-panel p-6 md:p-8 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="age" className="block text-cyan-200 mb-2">العمر</label>
                  <input type="number" id="age" value={userData.age} onChange={(e) => handleUserDataChange('age', e.target.value)} className="w-full holographic-input p-3 rounded-md" required />
                </div>
                <div>
                  <label htmlFor="duration" className="block text-cyan-200 mb-2">منذ متى وأنت تشعر بهذه الأعراض؟</label>
                  <input type="text" id="duration" value={userData.duration} onChange={(e) => handleUserDataChange('duration', e.target.value)} className="w-full holographic-input p-3 rounded-md" placeholder="مثال: يومان، أسبوع..." required />
                </div>
              </div>
              <div>
                <label htmlFor="chronicConditions" className="block text-cyan-200 mb-2">هل تعاني من أي أمراض مزمنة؟ (اختياري)</label>
                <input type="text" id="chronicConditions" value={userData.chronicConditions} onChange={(e) => handleUserDataChange('chronicConditions', e.target.value)} className="w-full holographic-input p-3 rounded-md" placeholder="مثال: سكري، ضغط مرتفع..." />
              </div>
              <div>
                <label htmlFor="medications" className="block text-cyan-200 mb-2">هل تتناول أي أدوية حاليًا؟ (اختياري)</label>
                <input type="text" id="medications" value={userData.medications} onChange={(e) => handleUserDataChange('medications', e.target.value)} className="w-full holographic-input p-3 rounded-md" placeholder="اكتب أسماء الأدوية إن وجدت" />
              </div>
              <div>
                <label htmlFor="painLevel" className="block text-cyan-200 mb-2">مستوى الألم (من 1 إلى 10)</label>
                <div className="flex items-center gap-4">
                  <input type="range" id="painLevel" min="1" max="10" value={userData.painLevel} onChange={(e) => handleUserDataChange('painLevel', parseInt(e.target.value))} className="w-full holographic-slider h-2 bg-cyan-900 rounded-lg appearance-none cursor-pointer" />
                  <span className="text-cyan-200 font-bold text-xl w-8 text-center">{userData.painLevel}</span>
                </div>
              </div>
              <div>
                 <label className="block text-cyan-200 mb-2">هل هناك أعراض أخرى؟</label>
                 <div className="flex flex-wrap gap-3">
                   {SYMPTOMS.map(symptom => (
                     <button
                       type="button"
                       key={symptom}
                       onClick={() => handleSymptomToggle(symptom)}
                       className={`px-4 py-2 rounded-full border text-sm transition-all duration-200 ${userData.otherSymptoms.includes(symptom) ? 'bg-cyan-400 text-gray-900 border-cyan-400' : 'border-cyan-500 text-cyan-200 hover:bg-cyan-500/20'}`}
                     >
                       {symptom}
                     </button>
                   ))}
                 </div>
              </div>
              <div className="text-center pt-4">
                 <button type="submit" className="holographic-btn px-10 py-3 rounded-lg text-lg font-semibold">
                   تحليل المعلومات
                 </button>
              </div>
            </form>
          </div>
        );
      
      case 'ANALYSIS':
        return (
          <div className="text-center fade-in">
             <h2 className="text-3xl font-bold text-cyan-300 mb-8">جاري تحليل البيانات...</h2>
             <Orb status="thinking" />
             <p className="mt-8 text-cyan-200 text-lg animate-pulse">لحظات من فضلك، أقوم بربط الأعراض بالمعلومات المتاحة.</p>
          </div>
        );

      case 'RESULTS':
        return (
          <div className="w-full max-w-5xl mx-auto fade-in space-y-6">
            <h2 className="text-3xl font-bold text-center text-cyan-300">{analysisResult?.greeting || "هذه هي النتائج الأولية لتحليلي"}</h2>
            
            <div className="holographic-panel p-6">
              <h3 className="text-xl font-bold text-cyan-300 mb-3 border-b border-cyan-500/50 pb-2">الأسباب المحتملة</h3>
              <ul className="space-y-3">
                {analysisResult?.possibleCauses.map((cause, i) => (
                  <li key={i}><strong className="text-cyan-100">{cause.name}:</strong> <span className="text-gray-300">{cause.description}</span></li>
                ))}
              </ul>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="holographic-panel p-6">
                <h3 className="text-xl font-bold text-cyan-300 mb-3 border-b border-cyan-500/50 pb-2">نصائح عامة وآمنة</h3>
                <ul className="list-disc pr-5 space-y-2 text-gray-300">
                  {analysisResult?.safeAdvice.map((advice, i) => <li key={i}>{advice}</li>)}
                </ul>
              </div>
              <div className="holographic-panel p-6">
                <h3 className="text-xl font-bold text-yellow-300 mb-3 border-b border-yellow-500/50 pb-2">متى يجب عليك زيارة الطبيب؟</h3>
                <ul className="list-disc pr-5 space-y-2 text-gray-300">
                  {analysisResult?.whenToSeeDoctor.map((item, i) => <li key={i}>{item}</li>)}
                </ul>
              </div>
            </div>

             <div className="holographic-panel p-6">
              <h3 className="text-xl font-bold text-cyan-300 mb-3 border-b border-cyan-500/50 pb-2">معلومات حول فئات الأدوية</h3>
              <div className="space-y-3">
                {analysisResult?.medicationCategories.map((med, i) => (
                  <div key={i}><strong className="text-cyan-100">{med.category}:</strong> <span className="text-gray-300">{med.description}</span></div>
                ))}
              </div>
            </div>

            <div className="holographic-panel p-4 bg-red-900/30 border-red-500/50 text-center">
              <p className="font-semibold text-red-200">{analysisResult?.disclaimer}</p>
            </div>
            
            <div className="text-center pt-4">
              <button onClick={startOver} className="holographic-btn px-10 py-3 rounded-lg text-lg font-semibold">
                البدء من جديد
              </button>
            </div>
          </div>
        );
      
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 overflow-hidden relative">
      <div className="absolute inset-0 bg-grid-cyan-500/10 [mask-image:radial-gradient(ellipse_at_center,transparent_20%,black)]"></div>
      <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_50%,rgba(0,200,255,0.1)_0%,rgba(10,10,15,0)_50%)]"></div>
      <main className="z-10 w-full flex items-center justify-center">
        {renderContent()}
      </main>
    </div>
  );
};

export default App;
