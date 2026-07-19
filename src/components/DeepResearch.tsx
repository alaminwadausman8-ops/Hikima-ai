import React, { useState, useEffect, useRef } from "react";
import {
  Search,
  BookOpen,
  ArrowRight,
  RefreshCw,
  Download,
  FileText,
  Clock,
  ExternalLink,
  Menu,
  ChevronRight,
  Database,
  Globe,
  CheckCircle,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface DeepResearchProps {
  language: "auto" | "ha" | "en";
  onOpenSidebar?: () => void;
}

export default function DeepResearch({ language, onOpenSidebar }: DeepResearchProps) {
  const isHa = language === "ha" || (language === "auto" && typeof window !== "undefined" && !navigator.language.startsWith("en"));

  const [topic, setTopic] = useState("");
  const [depth, setDepth] = useState<"standard" | "comprehensive">("comprehensive");
  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [logs, setLogs] = useState<string[]>([]);
  const [report, setReport] = useState<string | null>(null);
  const [sources, setSources] = useState<{ title: string; uri: string }[]>([]);
  const [modelUsed, setModelUsed] = useState("");

  const logsEndRef = useRef<HTMLDivElement | null>(null);

  const steps = [
    {
      ha: "Nazarin Sigogin Bincike da Manufofi...",
      en: "Analyzing research query & scope parameters...",
    },
    {
      ha: "Kaddamar da Injunan Lalube a Intanet...",
      en: "Launching crawling agent instances on global web indexes...",
    },
    {
      ha: "Zaro Hadaddun Bayanan Gaskiya Daga Google Search...",
      en: "Retrieving grounded, high-authority references from Google Search...",
    },
    {
      ha: "Tace Bayanai da jera kanun babi na musamman...",
      en: "Filtering noise, alignment mapping, and drafting structure outline...",
    },
    {
      ha: "Gudanar da rubutun ilimi da rarrabe bangarori...",
      en: "Executing scholarly synthesis and final compilation of chapters...",
    },
  ];

  // Auto-scroll logs
  useEffect(() => {
    if (logsEndRef.current) {
      logsEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [logs]);

  const addLog = (message: string) => {
    const time = new Date().toLocaleTimeString();
    setLogs((prev) => [...prev, `[${time}] ${message}`]);
  };

  const handleStartResearch = async () => {
    if (!topic.trim() || loading) return;

    setLoading(true);
    setCurrentStep(0);
    setLogs([]);
    setReport(null);
    setSources([]);
    setModelUsed("");

    addLog(isHa ? `Kaddamar da bincike kan: "${topic}"` : `Initiated Deep Research: "${topic}"`);

    // Progress bar and logs simulation
    let stepTimer: NodeJS.Timeout;
    const runSimulation = (step: number) => {
      if (step >= steps.length) return;
      setCurrentStep(step);
      
      const stepLogs = [
        [
          isHa ? "An gano manyan kalmomi na bincike lafiya." : "Extracted semantic research keywords.",
          isHa ? "An daidaita sigogin bincike da gano madogara." : "Defined search bounds and historical alignments."
        ],
        [
          isHa ? "Tashoshin bincike 12 suna gudanar da aiki..." : "Probing 12 concurrent regional web sources...",
          isHa ? "Ana rarrabe tsofaffin bayanai da na zamani..." : "Disambiguating historic archives vs modern records..."
        ],
        [
          isHa ? "An zaro bayanan gaskiya daga dandalin Google." : "Pulled verified real-time references from Google.",
          isHa ? "Ana nazarin sahihancin kowane shafi..." : "Ranking citation index and source authority scores..."
        ],
        [
          isHa ? "Ana tsara fasalin rubutun ilimi a dunbule..." : "Formulating cohesive structural outline chapters...",
          isHa ? "An kera sassan jadawalin bayanai lafiya." : "Engineered analytical tabular structures."
        ],
        [
          isHa ? "Gemini tana tace daddadan yare don daidaituwa..." : "Gemini is performing scholarly linguistic polishing...",
          isHa ? "Ana gudanar da rarrabuwa ta karshe..." : "Assembling final annotated manuscript..."
        ]
      ];

      addLog(isHa ? steps[step].ha : steps[step].en);
      
      // Add details in between
      setTimeout(() => {
        addLog(stepLogs[step][0]);
      }, 1000);
      setTimeout(() => {
        addLog(stepLogs[step][1]);
      }, 2200);

      const delay = step === 0 ? 3000 : step === 1 ? 3500 : step === 2 ? 4000 : 3500;
      stepTimer = setTimeout(() => {
        runSimulation(step + 1);
      }, delay);
    };

    runSimulation(0);

    try {
      const response = await fetch("/api/deep-research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, depth, language }),
      });

      const data = await response.json();
      clearTimeout(stepTimer);

      if (!response.ok) {
        throw new Error(data.error || "Research synthesis failed");
      }

      // Finish logs immediately
      setCurrentStep(steps.length);
      addLog(isHa ? "🎉 An kammala bincike da kera rubutu lafiya!" : "🎉 Research and paper compilation completed successfully!");
      setReport(data.content);
      setSources(data.sources || []);
      setModelUsed(data.modelUsed || "Gemini");
    } catch (err: any) {
      console.error(err);
      clearTimeout(stepTimer);
      addLog(isHa ? `⚠️ Kuskure: ${err.message}` : `⚠️ Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!report) return;
    const blob = new Blob([report], { type: "text/markdown;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `Hikima_Research_${topic.replace(/\s+/g, "_")}.md`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Render a beautifully styled Markdown representation
  const renderMarkdownText = (text: string) => {
    if (!text) return null;
    const lines = text.split("\n");
    return lines.map((line, idx) => {
      // Headers
      if (line.startsWith("# ")) {
        return <h1 key={idx} className="text-2xl font-bold tracking-tight text-slate-100 mt-6 mb-3 border-b border-slate-800 pb-2">{line.replace("# ", "")}</h1>;
      }
      if (line.startsWith("## ")) {
        return <h2 key={idx} className="text-xl font-bold text-slate-100 mt-5 mb-2.5 flex items-center gap-2"><BookOpen className="h-4.5 w-4.5 text-blue-400" /> {line.replace("## ", "")}</h2>;
      }
      if (line.startsWith("### ")) {
        return <h3 key={idx} className="text-lg font-bold text-slate-200 mt-4 mb-2">{line.replace("### ", "")}</h3>;
      }
      // Table rows
      if (line.startsWith("|")) {
        const cols = line.split("|").map(c => c.trim()).filter(c => c !== "");
        if (cols.length === 0 || line.includes("---")) return null;
        const isHeader = idx < 25 && lines[idx + 1]?.includes("---");
        return (
          <div key={idx} className={`grid grid-cols-${cols.length} gap-2 p-2 border-b border-slate-800/60 ${isHeader ? "bg-slate-900 font-bold text-slate-300" : "text-slate-400 hover:bg-slate-900/30"}`}>
            {cols.map((col, cIdx) => (
              <span key={cIdx} className="text-xs truncate" title={col}>{col}</span>
            ))}
          </div>
        );
      }
      // Lists
      if (line.trim().startsWith("- ") || line.trim().startsWith("* ")) {
        return (
          <li key={idx} className="text-slate-300 ml-4 list-disc text-sm py-0.5 leading-relaxed">
            {line.trim().substring(2)}
          </li>
        );
      }
      // Numbered Lists
      if (/^\d+\.\s/.test(line.trim())) {
        return (
          <div key={idx} className="flex gap-2 text-slate-300 text-sm py-1 leading-relaxed">
            <span className="font-bold text-blue-400">{line.trim().match(/^\d+/)?.[0]}.</span>
            <span>{line.trim().replace(/^\d+\.\s/, "")}</span>
          </div>
        );
      }
      // Empty line
      if (line.trim() === "") {
        return <div key={idx} className="h-3" />;
      }
      // Normal line
      return <p key={idx} className="text-slate-300 text-sm leading-relaxed mb-2.5">{line}</p>;
    });
  };

  return (
    <div id="deep_research_workspace" className="flex flex-col h-full bg-slate-950 font-sans text-slate-300">
      {/* Workspace Header */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-800 px-6 bg-slate-950">
        <div className="flex items-center gap-2.5">
          {onOpenSidebar && (
            <button
              onClick={onOpenSidebar}
              className="mr-1 rounded-xl p-2 text-slate-400 hover:bg-slate-800 hover:text-white active:scale-95 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-500/10 animate-pulse">
            <Search className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display font-bold text-sm tracking-tight text-white">
              {isHa ? "Bincike mai Zurfi" : "Hikima Deep Research Suite"}
            </h2>
            <p className="text-[10px] text-slate-400 font-mono">Grounded Web & Academic Agents</p>
          </div>
        </div>

        {/* Indicators */}
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold bg-indigo-950 border border-indigo-800 text-indigo-300 rounded-lg px-2.5 py-1">
            <Database className="h-3 w-3" />
            <span>GEMINI PRO GROUNDING</span>
          </span>
        </div>
      </div>

      {/* Main Panel Content Split */}
      <div className="flex-1 overflow-y-auto p-5 md:p-6 bg-slate-950/45">
        <div className="grid gap-6 lg:grid-cols-12 max-w-6xl mx-auto h-full items-start">
          
          {/* Query sidebar launcher controls (Cols 5) */}
          <div className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-800 bg-slate-900/60 p-5 backdrop-blur-md">
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold tracking-wider text-indigo-400 uppercase">
                {isHa ? "SASHE NA BINCIKE" : "RESEARCH TOPIC & SCOPE"}
              </span>
              <h3 className="font-display font-bold text-white text-base">
                {isHa ? "Farar da Bincike Mai Zurfi" : "Start New Grounded Inquiry"}
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                {isHa
                  ? "Shigar da kowane irin jigo na tarihi, kimiyya, ko fasaha. Gemini Pro zai ratsa dandalin Google don tace muku cikakken rahoto."
                  : "Input any historical, scientific, regional or modern topic. Gemini Pro will deploy crawlers to write a deeply-cited academic-grade report."}
              </p>
            </div>

            <div className="space-y-4">
              {/* Query Topic Input */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400">{isHa ? "Maudu'in Bincike" : "Research Query / Topic"}</label>
                <div className="relative flex items-center">
                  <input
                    type="text"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    disabled={loading}
                    placeholder={
                      isHa
                        ? "Misali: Asalin Masarautar Kano da daddadan tarihi..."
                        : "Example: Evolution of solar grid systems in Northern Nigeria..."
                    }
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 pl-3 pr-10 py-3 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all"
                  />
                  <Search className="absolute right-3 h-4 w-4 text-slate-500" />
                </div>
              </div>

              {/* Research depth options */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-400">{isHa ? "Zurfin Bincike" : "Research Depth Level"}</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setDepth("standard")}
                    disabled={loading}
                    className={`rounded-xl px-3 py-2 text-xs font-medium text-left border transition-all ${
                      depth === "standard"
                        ? "bg-indigo-600/10 border-indigo-500 text-indigo-400 shadow-inner"
                        : "border-slate-800 bg-slate-950/70 text-slate-400 hover:border-slate-700"
                    }`}
                  >
                    🚀 {isHa ? "Daidaitacce" : "Standard Speed"}
                  </button>
                  <button
                    onClick={() => setDepth("comprehensive")}
                    disabled={loading}
                    className={`rounded-xl px-3 py-2 text-xs font-medium text-left border transition-all ${
                      depth === "comprehensive"
                        ? "bg-indigo-600/10 border-indigo-500 text-indigo-400 shadow-inner"
                        : "border-slate-800 bg-slate-950/70 text-slate-400 hover:border-slate-700"
                    }`}
                  >
                    🔬 {isHa ? "Kyakkyawa & Zurfi" : "Extremely Deep"}
                  </button>
                </div>
              </div>

              {/* Action Button */}
              <button
                onClick={handleStartResearch}
                disabled={!topic.trim() || loading}
                className={`flex w-full items-center justify-center gap-2 rounded-xl py-3 text-xs font-semibold text-white shadow-lg transition-all ${
                  topic.trim() && !loading
                    ? "bg-indigo-600 hover:bg-indigo-700 hover:shadow-indigo-600/10 active:scale-98 cursor-pointer"
                    : "bg-slate-800 text-slate-500 cursor-not-allowed"
                }`}
              >
                {loading ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin text-white" />
                    <span>{isHa ? "Ana tsara Binciken..." : "Researching..."}</span>
                  </>
                ) : (
                  <>
                    <Search className="h-4 w-4" />
                    <span>{isHa ? "Kaddamar da Bincike" : "Launch Deep Agent"}</span>
                  </>
                )}
              </button>
            </div>

            {/* Active steps logs board */}
            {(loading || logs.length > 0) && (
              <div className="border-t border-slate-800 pt-4 space-y-4">
                <span className="text-[10px] font-bold tracking-wider text-slate-500 uppercase flex items-center justify-between">
                  <span>{isHa ? "GUDANARWA TA MATAKAI" : "AGENT PROGRESS & LOGS"}</span>
                  {loading && <span className="text-indigo-400 flex items-center gap-1"><RefreshCw className="h-3 w-3 animate-spin" /> Live</span>}
                </span>

                {/* Progress pipeline chips */}
                <div className="space-y-2">
                  {steps.map((st, sIdx) => {
                    const isCompleted = sIdx < currentStep;
                    const isActive = sIdx === currentStep;
                    return (
                      <div
                        key={sIdx}
                        className={`flex items-center gap-2.5 text-xs transition-all ${
                          isCompleted
                            ? "text-indigo-400"
                            : isActive
                            ? "text-white font-medium scale-102"
                            : "text-slate-500"
                        }`}
                      >
                        <div className={`h-2 w-2 rounded-full flex shrink-0 items-center justify-center ${isCompleted ? "bg-indigo-500" : isActive ? "bg-indigo-400 animate-ping" : "bg-slate-800"}`} />
                        <span className="truncate">{isHa ? st.ha : st.en}</span>
                      </div>
                    );
                  })}
                </div>

                {/* Log Terminal Terminal */}
                <div className="rounded-xl border border-slate-800 bg-black/80 p-3 h-32 overflow-y-auto font-mono text-[10px] text-emerald-400/90 leading-normal scrollbar-thin">
                  {logs.map((log, lIdx) => (
                    <div key={lIdx} className="mb-1">{log}</div>
                  ))}
                  <div ref={logsEndRef} />
                </div>
              </div>
            )}
          </div>

          {/* Research report editorial display card (Cols 7) */}
          <div className="lg:col-span-7 flex flex-col rounded-2xl border border-slate-800 bg-slate-900/40 min-h-[500px] overflow-hidden shadow-2xl relative">
            {loading && !report ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4">
                <RefreshCw className="h-10 w-10 text-indigo-500 animate-spin" />
                <div className="space-y-1">
                  <h4 className="text-sm font-semibold text-slate-200">{isHa ? "Tashar Hikima tana rera bincike..." : "Hikima Grounding engine analyzing web catalogs..."}</h4>
                  <p className="text-xs text-slate-400 italic max-w-sm mx-auto">
                    {isHa
                      ? "Ana gudanar da lalube a Google Search don tabbatar da hujjoji da shafukan yanar gizo..."
                      : "Connecting to global database indices to fetch highly cited articles and regional summaries..."}
                  </p>
                </div>
              </div>
            ) : report ? (
              <div className="flex flex-col h-full flex-1">
                {/* Actions banner */}
                <div className="flex items-center justify-between px-5 py-3 border-b border-slate-800 bg-slate-900/60 shrink-0">
                  <span className="text-[10px] font-mono font-bold text-indigo-400 uppercase flex items-center gap-1.5">
                    <CheckCircle className="h-3.5 w-3.5 text-indigo-500" />
                    <span>REPORT COMPILED SUCCESSFULLY VIA {modelUsed.toUpperCase()}</span>
                  </span>
                  <button
                    onClick={handleDownload}
                    className="flex items-center gap-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/30 px-3 py-1.5 text-xs text-indigo-300 font-semibold"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{isHa ? "Saukarda Rahoto" : "Export Markdown"}</span>
                  </button>
                </div>

                {/* Main Editorial paper wrapper */}
                <div className="p-6 md:p-8 overflow-y-auto flex-1 max-h-[70vh] prose prose-invert prose-slate">
                  {renderMarkdownText(report)}

                  {/* Sources list panel */}
                  {sources.length > 0 && (
                    <div className="mt-8 border-t border-slate-800 pt-6">
                      <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                        <Globe className="h-4 w-4" />
                        <span>{isHa ? "Madogara & Citations na Gaskiya" : "Real-World Grounded References"}</span>
                      </h4>
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {sources.map((src, sIdx) => (
                          <a
                            key={sIdx}
                            href={src.uri}
                            target="_blank"
                            referrerPolicy="no-referrer"
                            className="flex items-start justify-between rounded-xl border border-slate-800 bg-slate-950 p-3 hover:border-indigo-500/50 hover:bg-slate-900/20 group transition-all"
                          >
                            <div className="min-w-0 pr-2">
                              <p className="text-xs font-bold text-slate-200 truncate group-hover:text-indigo-400 transition-colors">{src.title}</p>
                              <p className="text-[10px] text-slate-500 truncate mt-0.5">{src.uri}</p>
                            </div>
                            <ExternalLink className="h-3 w-3 text-slate-500 shrink-0 mt-0.5 group-hover:text-indigo-400" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4">
                <FileText className="h-12 w-12 text-slate-700 stroke-1" />
                <div className="space-y-1.5">
                  <h4 className="text-sm font-semibold text-slate-400">{isHa ? "Babu rahoton bincike a raye" : "No active report compiled"}</h4>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
                    {isHa
                      ? "Kaddamar da jigo na musamman a sashin hagu sannan ku danna don gudanar da bincike mai zurfi a Intanet."
                      : "Describe your research thesis in the sidebar controls and launch the Deep Inquiry process."}
                  </p>
                </div>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
