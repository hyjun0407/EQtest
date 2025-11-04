import React, { useEffect, useMemo, useState } from "react";

// EQ Self-Assessment (KR/EN) — JSX 버전
// 변경사항: CSV 저장 기능 제거, 다국어 전환(한국어/영어) 추가
// - 점수만 공개(지표/Index 1~5)
// - 역문항 자동 채점
// - 모바일 스텝 모드(가로 640px 미만에서 자동 활성화)

// 다국어 리소스
const T = {
  ko: {
    title: "EQ 능력 검사 – 나의 감정 지능(EQ) 알아보기",
    instruction:
      "1(전혀 아니다) ~ 5(매우 그렇다)로 응답하세요. 결과에는 지표 이름이 아닌 숫자 점수만 표시됩니다.",
    stepMode: "모바일 질문 넘기기 모드",
    hostView: "진행자 보기",
    reverse: "역문항",
    reverseNote: "* 역문항 (채점 시 반대 방향 환산)",
    results: "결과",
    total: "총점",
    indexLabel: (i) => `지표${i}`,
    classification: { low: "낮음", mid: "보통", high: "높음" },
    resultNote:
      "각 지표는 5~25점이며, 5~14 낮음 / 15~19 보통 / 20~25 높음입니다. 지표 이름은 숨겨져 있습니다.",
    viewResults: "결과 보기",
    reset: "다시 하기",
    print: "인쇄/저장 (PDF)",
    footer:
      "개인정보는 수집되지 않습니다. 모든 응답과 계산은 이 브라우저 안에서만 처리됩니다.",
    facilitator: "설명 (진행자용)",
    progress: (a, b) => `${a}/${b} 문항 완료`,
    likert: [
      { v: 1, label: "전혀 아니다" },
      { v: 2, label: "아니다" },
      { v: 3, label: "보통이다" },
      { v: 4, label: "그렇다" },
      { v: 5, label: "매우 그렇다" },
    ],
    mapping: [
      { title: "지표1 → 자기 인식", desc: "내 감정·기분·트리거를 정확히 알아차리고 언어화하는 능력" },
      { title: "지표2 → 자기 규제", desc: "충동·분노·불안을 조절하고 상황에 맞게 반응을 선택하는 능력" },
      { title: "지표3 → 동기 부여", desc: "의미 있는 목표에 꾸준히 몰입하고 실패 후에도 회복하는 힘" },
      { title: "지표4 → 공감", desc: "상대의 감정·관점을 파악하고 그에 맞춰 반응하는 능력" },
      { title: "지표5 → 사회성 기술", desc: "협업·설득·갈등 중재 등 대인관계를 효과적으로 이끄는 기술" },
    ],
  },
  en: {
    title: "EQ Self-Assessment – Check Your Emotional Intelligence (EQ)",
    instruction:
      "Answer each item from 1 (Strongly disagree) to 5 (Strongly agree). Only numeric scores are shown; index names are hidden.",
    stepMode: "Mobile step-by-step mode",
    hostView: "Facilitator view",
    reverse: "Reverse-scored",
    reverseNote: "* Reverse-scored (value is flipped for scoring)",
    results: "Results",
    total: "Total",
    indexLabel: (i) => `Index ${i}`,
    classification: { low: "Low", mid: "Average", high: "High" },
    resultNote:
      "Each index ranges 5–25. 5–14 Low / 15–19 Average / 20–25 High. Index names are hidden.",
    viewResults: "View Results",
    reset: "Reset",
    print: "Print/Save (PDF)",
    footer:
      "No personal data is collected. All responses and scoring are processed in your browser only.",
    facilitator: "Facilitator Notes",
    progress: (a, b) => `${a}/${b} completed`,
    likert: [
      { v: 1, label: "Strongly disagree" },
      { v: 2, label: "Disagree" },
      { v: 3, label: "Neutral" },
      { v: 4, label: "Agree" },
      { v: 5, label: "Strongly agree" },
    ],
    mapping: [
      { title: "Index 1 → Self-Awareness", desc: "Recognize, name, and track your feelings and triggers accurately." },
      { title: "Index 2 → Self-Regulation", desc: "Manage impulses, anger, and anxiety; choose responses fit for the situation." },
      { title: "Index 3 → Motivation", desc: "Pursue meaningful goals consistently and bounce back after setbacks." },
      { title: "Index 4 → Empathy", desc: "Read others’ feelings/perspectives and adapt your response accordingly." },
      { title: "Index 5 → Social Skill", desc: "Collaborate, persuade, and mediate conflict effectively in relationships." },
    ],
  },
};

// 문항 (KO/EN)
const QUESTIONS_KO = [
  { id: "1-1", indicator: 1, reverse: false, text: "나는 순간 느끼는 감정을 정확히 말로 표현할 수 있다." },
  { id: "1-2", indicator: 1, reverse: false, text: "나는 어떤 상황이 나의 감정을 촉발하는지 알고 있다." },
  { id: "1-3", indicator: 1, reverse: false, text: "나의 감정이 타인에게 미치는 영향을 자주 돌아본다." },
  { id: "1-4", indicator: 1, reverse: false, text: "내 강점과 약점을 현실적으로 평가한다." },
  { id: "1-5", indicator: 1, reverse: true, text: "어떤 감정을 느끼는지 모호할 때가 많다." },

  { id: "2-1", indicator: 2, reverse: false, text: "감정이 격해져도 즉시 반응하기보다 한템포 멈춘다." },
  { id: "2-2", indicator: 2, reverse: false, text: "예기치 못한 변화에도 비교적 빨리 적응한다." },
  { id: "2-3", indicator: 2, reverse: true, text: "스트레스를 받으면 충동적인 말을 내뱉는다." },
  { id: "2-4", indicator: 2, reverse: false, text: "화가 나더라도 판단을 유보하고 생각을 정리한다." },
  { id: "2-5", indicator: 2, reverse: true, text: "계획이 바뀌면 크게 흔들려 대응이 어렵다." },

  { id: "3-1", indicator: 3, reverse: false, text: "도전적인 목표를 세우면 스스로 동기부여가 된다." },
  { id: "3-2", indicator: 3, reverse: false, text: "실패해도 배우며 다시 시도한다." },
  { id: "3-3", indicator: 3, reverse: false, text: "금전 보상보다 성취감이 더 큰 동기가 된다." },
  { id: "3-4", indicator: 3, reverse: false, text: "장기 목표를 위해 단기 유혹을 참고 꾸준히 노력한다." },
  { id: "3-5", indicator: 3, reverse: true, text: "실패하면 쉽게 의욕을 잃는다." },

  { id: "4-1", indicator: 4, reverse: false, text: "표정·목소리만으로도 상대의 기분을 어느 정도 읽는다." },
  { id: "4-2", indicator: 4, reverse: false, text: "내 주장과 달라도 먼저 듣고 이해하려 한다." },
  { id: "4-3", indicator: 4, reverse: false, text: "상대의 배경(문화/상황)에 맞게 반응을 조정한다." },
  { id: "4-4", indicator: 4, reverse: false, text: "불편한 피드백을 들어도 상대의 감정에 공감한다." },
  { id: "4-5", indicator: 4, reverse: true, text: "내 할 말이 급해 상대의 말을 자주 끊는다." },

  { id: "5-1", indicator: 5, reverse: true, text: "갈등이 생기면 피하려 하고 대화를 미룬다." },
  { id: "5-2", indicator: 5, reverse: false, text: "사람들과 아이디어를 연결하고 협업을 이끈다." },
  { id: "5-3", indicator: 5, reverse: false, text: "의견이 다른 사람들 사이의 갈등을 중재해 본 경험이 많다." },
  { id: "5-4", indicator: 5, reverse: false, text: "설득·협상이 필요할 때 메시지를 효과적으로 전한다." },
  { id: "5-5", indicator: 5, reverse: false, text: "관계를 넓히고 유지하는 데 시간을 투자한다." },
];

const QUESTIONS_EN = [
  { id: "1-1", indicator: 1, reverse: false, text: "I can put my momentary feelings into words accurately." },
  { id: "1-2", indicator: 1, reverse: false, text: "I know which situations tend to trigger my emotions." },
  { id: "1-3", indicator: 1, reverse: false, text: "I often reflect on how my emotions affect others." },
  { id: "1-4", indicator: 1, reverse: false, text: "I assess my strengths and weaknesses realistically." },
  { id: "1-5", indicator: 1, reverse: true, text: "I’m often unsure what exactly I’m feeling." },

  { id: "2-1", indicator: 2, reverse: false, text: "Even when emotions run high, I pause before reacting." },
  { id: "2-2", indicator: 2, reverse: false, text: "I adapt fairly quickly to unexpected changes." },
  { id: "2-3", indicator: 2, reverse: true, text: "Under stress, I blurt out impulsive remarks." },
  { id: "2-4", indicator: 2, reverse: false, text: "Even when angry, I withhold judgment and organize my thoughts." },
  { id: "2-5", indicator: 2, reverse: true, text: "When plans change, I’m shaken and struggle to respond." },

  { id: "3-1", indicator: 3, reverse: false, text: "Challenging goals make me feel self-motivated." },
  { id: "3-2", indicator: 3, reverse: false, text: "I learn from failure and try again." },
  { id: "3-3", indicator: 3, reverse: false, text: "A sense of achievement motivates me more than money." },
  { id: "3-4", indicator: 3, reverse: false, text: "For long-term goals, I resist short-term temptations and keep at it." },
  { id: "3-5", indicator: 3, reverse: true, text: "After failing, I quickly lose motivation." },

  { id: "4-1", indicator: 4, reverse: false, text: "From facial expressions and tone alone, I can gauge someone’s mood." },
  { id: "4-2", indicator: 4, reverse: false, text: "Even when I disagree, I listen first and try to understand." },
  { id: "4-3", indicator: 4, reverse: false, text: "I adjust my response to fit the person’s background/context." },
  { id: "4-4", indicator: 4, reverse: false, text: "Even with uncomfortable feedback, I empathize with the other’s feelings." },
  { id: "4-5", indicator: 4, reverse: true, text: "I often interrupt others because I’m eager to speak." },

  { id: "5-1", indicator: 5, reverse: true, text: "When conflict arises, I avoid it and postpone the conversation." },
  { id: "5-2", indicator: 5, reverse: false, text: "I connect people/ideas and help lead collaboration." },
  { id: "5-3", indicator: 5, reverse: false, text: "I have many experiences mediating between differing opinions." },
  { id: "5-4", indicator: 5, reverse: false, text: "When persuasion/negotiation is needed, I convey the message effectively." },
  { id: "5-5", indicator: 5, reverse: false, text: "I invest time in building and maintaining relationships." },
];

function getQuestions(lang) {
  return lang === "en" ? QUESTIONS_EN : QUESTIONS_KO;
}

function classifyLabel(lang, score) {
  if (score <= 14) return T[lang].classification.low;
  if (score <= 19) return T[lang].classification.mid;
  return T[lang].classification.high;
}

function useScores(answers, qs) {
  return useMemo(() => {
    const byIndex = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    for (const q of qs) {
      const raw = answers[q.id];
      if (!raw) continue;
      const val = q.reverse ? 6 - raw : raw;
      byIndex[q.indicator] += val;
    }
    const total = Object.values(byIndex).reduce((a, b) => a + b, 0);
    return { byIndex, total };
  }, [answers, qs]);
}

function Bar({ value }) {
  const pct = Math.round((value / 25) * 100);
  return (
    <div className="w-full bg-gray-100 rounded-xl h-3" aria-hidden>
      <div
        className="h-3 rounded-xl transition-all"
        style={{ width: `${pct}%`, backgroundColor: "#60a5fa" }}
        aria-valuemin={0}
        aria-valuemax={25}
        aria-valuenow={value}
        role="progressbar"
      />
    </div>
  );
}

export default function App() {
  const [lang, setLang] = useState(() => {
    try { return localStorage.getItem("eq_lang") || "ko"; } catch { return "ko"; }
  });
  const [answers, setAnswers] = useState(() => {
    try { const saved = localStorage.getItem("eq_answers"); return saved ? JSON.parse(saved) : {}; } catch { return {}; }
  });
  const [submitted, setSubmitted] = useState(false);
  const [showHostView, setShowHostView] = useState(false);
  const [stepMode, setStepMode] = useState(false);
  const [step, setStep] = useState(0);

  const qs = getQuestions(lang);
  const LIKERT_LOCAL = T[lang].likert;

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 640px)");
    setStepMode(mq.matches);
    const onChange = (e) => setStepMode(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => { try { localStorage.setItem("eq_answers", JSON.stringify(answers)); } catch {} }, [answers]);
  useEffect(() => { try { localStorage.setItem("eq_lang", lang); } catch {} }, [lang]);

  const { byIndex, total } = useScores(answers, qs);
  const allAnswered = qs.length === Object.keys(answers).length;
  const answeredCount = Object.keys(answers).length;

  const handleSelect = (qid, v) => {
    setAnswers((prev) => ({ ...prev, [qid]: v }));
    if (stepMode) {
      const idx = qs.findIndex((q) => q.id === qid);
      if (idx > -1 && idx < qs.length - 1) setTimeout(() => setStep(idx + 1), 80);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!allAnswered) return;
    setSubmitted(true);
    setTimeout(() => { document.getElementById("results")?.scrollIntoView({ behavior: "smooth", block: "start" }); }, 50);
  };

  const reset = () => {
    setAnswers({}); setSubmitted(false); setStep(0);
    try { localStorage.removeItem("eq_answers"); } catch {}
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const progressPct = Math.round((answeredCount / qs.length) * 100);

  const LangToggle = () => (
    <div className="flex items-center rounded-xl border border-gray-200 overflow-hidden">
      <button onClick={() => setLang("ko")} className={`px-3 py-1.5 text-sm ${lang === "ko" ? "bg-sky-600 text-white" : "bg-white text-gray-700"}`}>KR</button>
      <button onClick={() => setLang("en")} className={`px-3 py-1.5 text-sm ${lang === "en" ? "bg-sky-600 text-white" : "bg-white text-gray-700"}`}>EN</button>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-sky-50 text-gray-800">
      <header className="max-w-3xl mx-auto px-5 pt-8 pb-4 sticky top-0 bg-gradient-to-b from-white/90 to-sky-50/80 backdrop-blur z-20">
        <div className="flex items-start gap-3 justify-between">
          <div className="flex-1">
            <h1 className="text-xl md:text-3xl font-semibold tracking-tight">{T[lang].title}</h1>
            <p className="mt-2 text-sm md:text-base text-gray-600">{T[lang].instruction}</p>
          </div>
          <LangToggle />
        </div>
        <div className="mt-3">
          <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
            <span>{T[lang].progress(answeredCount, qs.length)}</span>
            <span>{progressPct}%</span>
          </div>
          <div className="w-full h-2 bg-gray-100 rounded-full" aria-hidden>
            <div className="h-2 rounded-full" style={{ width: `${progressPct}%`, backgroundColor: "#0ea5e9" }} />
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-5 pb-24">
        <div className="flex items-center gap-3 text-sm mt-4">
          <label className="inline-flex items-center gap-2">
            <input id="stepmode" type="checkbox" className="w-4 h-4 accent-sky-600" checked={stepMode} onChange={(e) => setStepMode(e.target.checked)} />
            <span className="text-gray-700">{T[lang].stepMode}</span>
          </label>
          <div className="ml-auto flex items-center gap-2">
            <input id="host" type="checkbox" className="w-4 h-4 accent-sky-600" checked={showHostView} onChange={(e) => setShowHostView(e.target.checked)} />
            <label htmlFor="host" className="text-gray-700">{T[lang].hostView}</label>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 md:p-7 mt-4">
          {!stepMode && (
            <div className="grid gap-5">
              {qs.map((q, idx) => (
                <QuestionItem key={q.id} idx={idx} q={q} value={answers[q.id]} onSelect={handleSelect} lang={lang} />
              ))}
            </div>
          )}

          {stepMode && (
            <StepQuestion step={step} setStep={setStep} q={qs[step]} total={qs.length} value={answers[qs[step].id]} onSelect={handleSelect} lang={lang} />
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button type="submit" disabled={!allAnswered} className={`rounded-xl px-5 py-3 text-white font-medium shadow w-full sm:w-auto ${allAnswered ? "bg-sky-600 hover:bg-sky-700" : "bg-gray-300 cursor-not-allowed"}`}>
              {T[lang].viewResults}
            </button>
            <button type="button" onClick={reset} className="rounded-xl px-5 py-3 bg-white border border-gray-200 hover:bg-gray-50 font-medium w-full sm:w-auto">
              {T[lang].reset}
            </button>
          </div>
        </form>

        {submitted && (
          <section id="results" className="mt-6 bg-white rounded-2xl shadow-sm border border-gray-100 p-4 md:p-7">
            <div className="flex items-center justify-between">
              <h3 className="text-lg md:text-xl font-semibold">{T[lang].results}</h3>
              <div className="text-sm text-gray-500">{T[lang].total} {total} / 125</div>
            </div>
            <p className="mt-2 text-sm text-gray-600">{T[lang].resultNote}</p>

            <div className="mt-4 grid gap-4">
              {[1,2,3,4,5].map((i) => {
                const v = byIndex[i] || 0;
                return (
                  <div key={i} className="rounded-xl border border-gray-100 p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="font-semibold">{T[lang].indexLabel(i)}</div>
                      <div className="text-sm text-gray-600">{v} / 25 · {classifyLabel(lang, v)}</div>
                    </div>
                    <Bar value={v} />
                  </div>
                );
              })}
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button onClick={() => window.print()} className="rounded-xl px-4 py-2.5 bg-white border border-gray-200 hover:bg-gray-50 font-medium">{T[lang].print}</button>
            </div>

            {/* Quiz (drag & drop) */}
            <div className="mt-10 border-t pt-6">
              <Quiz lang={lang} />
            </div>

            {showHostView && (
              <div className="mt-8 border-t pt-6">
                <h4 className="text-base md:text-lg font-semibold">{T[lang].facilitator}</h4>
                <div className="mt-4 grid gap-3">
                  {T[lang].mapping.map((m, i) => (<HostCard key={i} title={m.title} desc={m.desc} />))}
                </div>
              </div>
            )}
          </section>
        )}

        <p className="mt-10 text-center text-xs text-gray-500">{T[lang].footer}</p>
      </main>

      <div className="fixed bottom-0 left-0 right-0 border-t border-gray-200 bg-white/95 backdrop-blur p-3 md:hidden">
        <div className="max-w-3xl mx-auto flex gap-3">
          <button onClick={() => window.print()} className="flex-1 rounded-xl px-4 py-3 bg-white border border-gray-200 text-gray-800 font-medium">{T[lang].print}</button>
          <button disabled={!allAnswered} onClick={(e) => { if (!allAnswered) return; e.preventDefault(); setSubmitted(true); setTimeout(() => { document.getElementById("results")?.scrollIntoView({ behavior: "smooth", block: "start" }); }, 50); }} className={`flex-1 rounded-xl px-4 py-3 text-white font-medium shadow ${allAnswered ? "bg-sky-600" : "bg-gray-300"}`}>{T[lang].viewResults}</button>
        </div>
      </div>
    </div>
  );
}

function QuestionItem({ idx, q, value, onSelect, lang }){
  return (
    <div className="rounded-xl border border-gray-100 p-4 hover:bg-gray-50/60 transition">
      <div className="flex items-start gap-3">
        <div className="mt-1 text-gray-400 text-sm w-12 shrink-0">Q{idx + 1}</div>
        <div className="flex-1">
          <p className="leading-relaxed text-[15px]">{q.text}</p>
          <LikertRow q={q} value={value} onSelect={onSelect} lang={lang} />
          {q.reverse && (
            <div className="mt-2 text-[11px] text-gray-400">{T[lang].reverseNote}</div>
          )}
        </div>
      </div>
    </div>
  );
}

function StepQuestion({ step, setStep, q, total, value, onSelect, lang }) {
  const idx = step;
  const prev = () => setStep(Math.max(0, step - 1));
  const next = () => setStep(Math.min(total - 1, step + 1));

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  return (
    <div className="rounded-2xl border border-gray-100 p-4">
      <div className="flex items-center justify-between mb-2 text-sm text-gray-500">
        <span>{lang === "ko" ? "문항" : "Item"} {idx + 1} / {total}</span>
        {q.reverse && <span className="text-[11px]">{T[lang].reverse}</span>}
      </div>
      <p className="text-base leading-relaxed">{q.text}</p>
      <LikertRow q={q} value={value} onSelect={onSelect} lang={lang} big />
      <div className="mt-4 flex gap-2">
        <button onClick={prev} disabled={idx === 0} className="flex-1 rounded-xl px-4 py-3 bg-white border border-gray-200 disabled:opacity-50">{lang === "ko" ? "이전" : "Prev"}</button>
        <button onClick={next} disabled={idx === total - 1} className="flex-1 rounded-xl px-4 py-3 bg-white border border-gray-200 disabled:opacity-50">{lang === "ko" ? "다음" : "Next"}</button>
      </div>
    </div>
  );
}

function LikertRow({ q, value, onSelect, lang, big = false }) {
  const likert = T[lang].likert;
  return (
    <div className="mt-3 grid grid-cols-5 gap-2">
      {likert.map((o) => {
        const name = `q-${q.id}`;
        const checked = value === o.v;
        return (
          <label
            key={o.v}
            htmlFor={`${name}-${o.v}`}
            className={`cursor-pointer select-none rounded-xl border px-3 py-${big ? "3.5" : "2"} text-sm md:text-base text-center transition ${
              checked ? "bg-sky-500 text-white border-sky-500 shadow" : "bg-white hover:bg-gray-100 text-gray-700 border-gray-200"
            }`}
            style={{ minHeight: big ? 48 : 40 }}
          >
            <input
              id={`${name}-${o.v}`}
              type="radio"
              name={name}
              value={o.v}
              checked={checked}
              onChange={() => onSelect(q.id, o.v)}
              className="sr-only"
              aria-label={`${o.v} - ${o.label}`}
            />
            <div className="font-semibold">{o.v}</div>
            <div className="text-[11px] opacity-80">{o.label}</div>
          </label>
        );
      })}
    </div>
  );
}

function HostCard({ title, desc }) {
  return (
    <div className="rounded-xl border p-4">
      <div className="font-semibold">{title}</div>
      <div className="text-sm text-gray-600 mt-1">{desc}</div>
    </div>
  );
}

// ===== Quiz Components =====
const CAT_IDS = ["sa","sr","mot","emp","soc"]; // 1:sa, 2:sr, 3:mot, 4:emp, 5:soc
const ANSWER_KEY = { 1: "sa", 2: "sr", 3: "mot", 4: "emp", 5: "soc" };

// 언어별 라벨
T.ko.quiz = {
  title: "퀴즈: 각 지표가 무엇을 의미하는지 맞춰보세요",
  hint: "라벨을 끌어서 지표 상자에 놓거나, 라벨을 선택한 후 상자를 탭해 배치하세요.",
  check: "채점하기",
  clearAll: "전체 비우기",
  clearWrong: "오답만 비우기",
  shuffle: "섞기",
  correctCount: (n) => `${n}/5 정답`,
  cats: [
    { id: "sa", label: "자기 인식" },
    { id: "sr", label: "자기 규제" },
    { id: "mot", label: "동기 부여" },
    { id: "emp", label: "공감" },
    { id: "soc", label: "사회성 기술" },
  ],
};
T.en.quiz = {
  title: "Quiz: Guess what each index stands for",
  hint: "Drag a label onto an index box, or tap a label then tap a box to place it.",
  check: "Check answers",
  clearAll: "Clear all",
  clearWrong: "Clear wrong only",
  shuffle: "Shuffle",
  correctCount: (n) => `${n}/5 correct`,
  cats: [
    { id: "sa", label: "Self-Awareness" },
    { id: "sr", label: "Self-Regulation" },
    { id: "mot", label: "Motivation" },
    { id: "emp", label: "Empathy" },
    { id: "soc", label: "Social Skill" },
  ],
};

function Quiz({ lang }) {
  const [cats, setCats] = useState(() => shuffle(T[lang].quiz.cats));
  const [selected, setSelected] = useState(null); // 선택된 라벨 id (탭 배치용)
  const [slots, setSlots] = useState({ 1: null, 2: null, 3: null, 4: null, 5: null });
  const [checked, setChecked] = useState(false);

  useEffect(() => { // 언어 바뀌면 리셋
    setCats(shuffle(T[lang].quiz.cats));
    setSelected(null);
    setSlots({ 1: null, 2: null, 3: null, 4: null, 5: null });
    setChecked(false);
  }, [lang]);

  const used = new Set(Object.values(slots).filter(Boolean));

  function onDragStart(e, id) { e.dataTransfer.setData("text/plain", id); }
  function onDrop(slotIndex, id) {
    setSlots((prev) => {
      // 라벨 중복 배치 방지: 기존 위치에서 제거
      const next = { ...prev };
      for (const k of [1,2,3,4,5]) if (next[k] === id) next[k] = null;
      next[slotIndex] = id;
      return next;
    });
    setSelected(null);
  }

  function handleDrop(slotIndex, e) {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain");
    if (id) onDrop(slotIndex, id);
  }

  function placeByTap(slotIndex) { if (selected) onDrop(slotIndex, selected); }

  function clearAll() { setSlots({ 1: null, 2: null, 3: null, 4: null, 5: null }); setChecked(false); }
  function clearWrong() {
    setSlots((prev) => {
      const next = { ...prev };
      for (const i of [1,2,3,4,5]) if (next[i] && next[i] !== ANSWER_KEY[i]) next[i] = null;
      return next;
    });
    setChecked(false);
  }
  function shuffleCats() { setCats(shuffle(cats)); setChecked(false); }

  const correctCount = [1,2,3,4,5].filter((i) => slots[i] && slots[i] === ANSWER_KEY[i]).length;

  return (
    <div>
      <h4 className="text-base md:text-lg font-semibold">{T[lang].quiz.title}</h4>
      <p className="text-sm text-gray-600 mt-1">{T[lang].quiz.hint}</p>

      {/* Draggables */}
      <div className="mt-4 flex flex-wrap gap-2">
        {cats.map((c) => (
          <button
            key={c.id}
            draggable
            onDragStart={(e) => onDragStart(e, c.id)}
            onClick={() => setSelected(selected === c.id ? null : c.id)}
            className={`px-3 py-2 rounded-xl border text-sm ${selected === c.id ? "bg-sky-600 text-white border-sky-600" : used.has(c.id) ? "bg-gray-100 text-gray-400 border-gray-200" : "bg-white hover:bg-gray-50 border-gray-200"}`}
            aria-pressed={selected === c.id}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Slots */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
        {[1,2,3,4,5].map((i) => {
          const placed = slots[i];
          const isCorrect = placed && placed === ANSWER_KEY[i];
          const label = placed ? T[lang].quiz.cats.find((c) => c.id === placed)?.label : null;
          return (
            <div
              key={i}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => handleDrop(i, e)}
              onClick={() => placeByTap(i)}
              className={`rounded-2xl border p-4 flex items-center justify-between ${checked ? (isCorrect ? "border-emerald-400 bg-emerald-50" : "border-rose-300 bg-rose-50") : "border-gray-200 bg-white"}`}
              role="button"
              aria-label={`${i} slot`}
            >
              <div>
                <div className="text-sm text-gray-500">{T[lang].indexLabel(i)}</div>
                <div className="text-base font-semibold">{label || (lang === 'ko' ? '라벨을 놓으세요' : 'Drop a label')}</div>
              </div>
              <div className="flex items-center gap-2">
                {checked && placed && (
                  <span className={`text-sm ${isCorrect ? "text-emerald-600" : "text-rose-600"}`}>{isCorrect ? "✅" : "❌"}</span>
                )}
                {placed && (
                  <button
                    onClick={(e) => { e.stopPropagation(); setSlots((prev) => ({ ...prev, [i]: null })); setChecked(false); }}
                    className="text-xs px-2 py-1 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50"
                  >
                    {lang === 'ko' ? '지우기' : 'Clear'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Actions */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button onClick={() => setChecked(true)} className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium">{T[lang].quiz.check}</button>
        <button onClick={clearWrong} className="px-4 py-2 rounded-xl bg-white border border-gray-200 hover:bg-gray-50 text-sm">{T[lang].quiz.clearWrong}</button>
        <button onClick={clearAll} className="px-4 py-2 rounded-xl bg-white border border-gray-200 hover:bg-gray-50 text-sm">{T[lang].quiz.clearAll}</button>
        <button onClick={shuffleCats} className="px-4 py-2 rounded-xl bg-white border border-gray-200 hover:bg-gray-50 text-sm">{T[lang].quiz.shuffle}</button>
        {checked && (
          <span className="ml-auto text-sm text-gray-700">{T[lang].quiz.correctCount(correctCount)}</span>
        )}
      </div>
    </div>
  );
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
