import React, { useState, useEffect, useRef } from "react";
import {
  Sparkles,
  Send,
  Brain,
  Search,
  Volume2,
  VolumeX,
  Copy,
  Trash2,
  Plus,
  MessageSquare,
  Menu,
  X,
  Image,
  Download,
  Languages,
  ChevronRight,
  Check,
  AlertCircle,
  RefreshCw,
  Heart,
  Github,
  BookOpen,
  Code2,
  Compass,
  Lightbulb,
  Crown,
  CreditCard,
  Coins,
  Lock,
  Paperclip,
  FileText,
  Globe,
  Layers,
  Music,
  Palette,
  Video,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Thread, Message, PersonaType, PersonaInfo } from "./types";

import DeepResearch from "./components/DeepResearch";

// Suggested prompt chips
const SUGGESTIONS = [
  {
    ha: "Bani labarin asalin Masarautar Kano da daddadan tarihi",
    en: "Tell me the rich history and origins of the Kano Emirate",
    icon: Compass,
    color: "text-amber-500 bg-amber-50",
  },
  {
    ha: "Rubuta lambobin React Custom Hook domin duba girman allo",
    en: "Write a React custom hook for responsive window dimensions",
    icon: Code2,
    color: "text-blue-500 bg-blue-50",
  },
  {
    ha: "Tsara mini tatsuniya kan taimakon juna da kyawawan dabi'u",
    en: "Compose a beautiful folklore story about mutual help and ethics",
    icon: BookOpen,
    color: "text-emerald-500 bg-emerald-50",
  },
  {
    ha: "Bayyana yadda Quantum Computing yake a cikin sauki",
    en: "Explain how Quantum Computing works in very simple terms",
    icon: Lightbulb,
    color: "text-purple-500 bg-purple-50",
  },
];

// Supported Personas
const PERSONAS: PersonaInfo[] = [
  {
    id: "hikima",
    nameHa: "Hikima",
    nameEn: "Wisdom Sage",
    titleHa: "Babban Malami",
    titleEn: "Universal Guide",
    descHa: "Masani kowace tambaya cikin sauki da zurfin tunani.",
    descEn: "Intelligent, balanced general assistant for reasoning & Q&A.",
    avatar: "sage",
    color: "bg-blue-500 text-white",
  },
  {
    id: "cultural",
    nameHa: "Malami",
    nameEn: "Griot & Scholar",
    titleHa: "Jagoran Al'ada",
    titleEn: "Heritage Expert",
    descHa: "Masani kan al'adu, tarihi, adabi da karuruwan kasar Hausa.",
    descEn: "Specialist in Hausa history, folklore, and traditional wisdom.",
    avatar: "culture",
    color: "bg-amber-500 text-white",
  },
  {
    id: "coder",
    nameHa: "Gwanin Lambobi",
    nameEn: "Code Architect",
    titleHa: "Injiniyan Kwamfuta",
    titleEn: "Systems Architect",
    descHa: "Gwani wajen tsara lambobin kwamfuta (codes) da warware lissafi.",
    descEn: "Computer systems engineer specialized in code and engineering.",
    avatar: "code",
    color: "bg-teal-500 text-white",
  },
  {
    id: "creative",
    nameHa: "Marubuci",
    nameEn: "The Poet",
    titleHa: "Inshora & Wakoki",
    titleEn: "Creative Mind",
    descHa: "Mai tsara wakoki, wasanni da daddadan kagaggun labarai.",
    descEn: "Storyteller & creative writer producing beautiful prose and lyrics.",
    avatar: "creative",
    color: "bg-rose-500 text-white",
  },
];

export default function App() {
  const [threads, setThreads] = useState<Thread[]>([]);
  const [currentThreadId, setCurrentThreadId] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<"chat" | "research">("chat");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Gemini Attachment States
  const [attachedFile, setAttachedFile] = useState<{ name: string; content: string } | null>(null);
  const [attachedMedia, setAttachedMedia] = useState<{ name: string; type: "image" | "audio" | "video"; base64: string } | null>(null);
  const [showAttachMenu, setShowAttachMenu] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);

  // Default thread creation configuration
  const [selectedModel, setSelectedModel] = useState("gemini-3.5-flash");
  const [selectedPersona, setSelectedPersona] = useState<PersonaType>("hikima");
  const [selectedLanguage, setSelectedLanguage] = useState<"auto" | "ha" | "en">("auto");
  const [useSearch, setUseSearch] = useState(false);
  const [useThinking, setUseThinking] = useState(true);

  // Audio / TTS state variables
  const [playingMessageId, setPlayingMessageId] = useState<string | null>(null);
  const [ttsLoadingId, setTtsLoadingId] = useState<string | null>(null);
  const [ttsVoice, setTtsVoice] = useState<"Zephyr" | "Kore" | "Puck" | "Charon" | "Fenrir">("Zephyr");
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Premium status & Upgrade modal
  const [isPremium, setIsPremium] = useState<boolean>(() => {
    return localStorage.getItem("hikima_premium") === "true";
  });
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [upgradeTab, setUpgradeTab] = useState<"features" | "checkout" | "dev_info">("features");
  const [selectedPlan, setSelectedPlan] = useState<"monthly" | "lifetime">("monthly");
  const [cardName, setCardName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  // Mobile drawer UI
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Load threads from local storage on init
  useEffect(() => {
    const saved = localStorage.getItem("hikima_ai_threads");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setThreads(parsed);
        if (parsed.length > 0) {
          setCurrentThreadId(parsed[0].id);
        }
      } catch (e) {
        console.error("Failed to parse saved threads", e);
      }
    }
  }, []);

  // Save threads to local storage whenever they change
  const saveThreads = (updated: Thread[]) => {
    setThreads(updated);
    localStorage.setItem("hikima_ai_threads", JSON.stringify(updated));
  };

  const currentThread = threads.find((t) => t.id === currentThreadId) || null;

  // Auto scroll to the bottom of the chat view
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [currentThread?.messages, loading]);

  // Clean up audio playback on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  const handleCreateNewThread = (overrideConfig?: Partial<Thread>) => {
    const newThread: Thread = {
      id: "thread_" + Date.now(),
      title: overrideConfig?.title || (selectedLanguage === "ha" ? "Sabuwar Tattaunawa" : "New Chat Session"),
      messages: [],
      model: overrideConfig?.model || selectedModel,
      persona: overrideConfig?.persona || selectedPersona,
      language: overrideConfig?.language || selectedLanguage,
      useSearch: overrideConfig?.useSearch !== undefined ? overrideConfig?.useSearch : useSearch,
      useThinking: overrideConfig?.useThinking !== undefined ? overrideConfig?.useThinking : useThinking,
      createdAt: new Date().toISOString(),
    };

    const updated = [newThread, ...threads];
    saveThreads(updated);
    setCurrentThreadId(newThread.id);
    setIsSidebarOpen(false);
  };

  const handleDeleteThread = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = threads.filter((t) => t.id !== id);
    saveThreads(updated);
    if (currentThreadId === id) {
      setCurrentThreadId(updated.length > 0 ? updated[0].id : null);
    }
  };

  const handleClearAllThreads = () => {
    if (confirm(selectedLanguage === "ha" ? "Shin kuna da tabbacin share duka tattaunawar?" : "Are you sure you want to delete all chat sessions?")) {
      saveThreads([]);
      setCurrentThreadId(null);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Limit text files to 5MB
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      alert(selectedLanguage === "ha"
        ? "Wannan fayil din ya yi girma da yawa. Da fatan za a zabi fayil din da bai wuce 5MB ba."
        : "File is too large. Please select a file under 5MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setAttachedFile({
        name: file.name,
        content: text,
      });
      setAttachedMedia(null);
    };
    reader.readAsText(file);
    
    // Reset inputs
    e.target.value = "";
  };

  const handleMediaChange = (type: "image" | "audio" | "video", e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Limit media files to 15MB to keep JSON request sizes reasonable
    const maxSize = 15 * 1024 * 1024;
    if (file.size > maxSize) {
      alert(selectedLanguage === "ha"
        ? "Wannan fayil din ya yi girma da yawa. Da fatan za a zabi fayil din da bai wuce 15MB ba."
        : "File is too large. Please select a file under 15MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      setAttachedMedia({
        name: file.name,
        type,
        base64,
      });
      setAttachedFile(null);
    };
    reader.readAsDataURL(file);

    // Reset inputs
    e.target.value = "";
  };

  const handleSendMessage = async (customText?: string) => {
    const textToSend = customText || input;
    if (!textToSend.trim() && !attachedFile && !attachedMedia) return;

    let targetThread = currentThread;
    let isNew = false;

    // Auto-create thread if none exists
    if (!targetThread) {
      isNew = true;
      const firstWord = textToSend ? textToSend.split(" ").slice(0, 4).join(" ") : (selectedLanguage === "ha" ? "Tattaunawa" : "Chat Session");
      const tempThread: Thread = {
        id: "thread_" + Date.now(),
        title: firstWord || (selectedLanguage === "ha" ? "Tattaunawa" : "Chat Session"),
        messages: [],
        model: selectedModel,
        persona: selectedPersona,
        language: selectedLanguage,
        useSearch: useSearch,
        useThinking: useThinking,
        createdAt: new Date().toISOString(),
      };
      targetThread = tempThread;
      setCurrentThreadId(tempThread.id);
    }

    let finalContent = textToSend;
    if (attachedFile) {
      finalContent = `[Document File Attachment: ${attachedFile.name}]\n---\n${attachedFile.content}\n---\n\nUser Prompt: ${textToSend || (selectedLanguage === "ha" ? "Bincika wannan fayil" : "Analyze this attached file")}`;
    } else if (attachedMedia && !finalContent.trim()) {
      finalContent = selectedLanguage === "ha" ? "Bincika wannan fayil din kaji ko me ke ciki" : "Analyze this attached media file and tell me what is in it";
    }

    const userMsg: Message = {
      id: "msg_" + Date.now(),
      role: "user",
      content: finalContent,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      fileName: attachedFile ? attachedFile.name : undefined,
      image: attachedMedia ? attachedMedia.base64 : undefined,
    };

    const updatedMessages = [...targetThread.messages, userMsg];
    
    // If it's the first message, rename the thread title based on the first prompt
    let title = targetThread.title;
    if (targetThread.messages.length === 0) {
      const displayTitle = textToSend || (attachedFile ? attachedFile.name : attachedMedia ? attachedMedia.name : "Attachment analysis");
      title = displayTitle.length > 30 ? displayTitle.substring(0, 30) + "..." : displayTitle;
    }

    const updatedThread: Thread = {
      ...targetThread,
      title,
      messages: updatedMessages,
    };

    // Correctly calculate state deterministically
    const nextThreadsState = isNew
      ? [updatedThread, ...threads]
      : threads.map((t) => (t.id === targetThread!.id ? updatedThread : t));

    saveThreads(nextThreadsState);
    setInput("");
    setAttachedFile(null);
    setAttachedMedia(null);
    setLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updatedMessages.map((m) => ({ role: m.role, content: m.content, image: m.image })),
          model: targetThread.model,
          useSearch: targetThread.useSearch,
          useThinking: targetThread.useThinking,
          language: targetThread.language,
          persona: targetThread.persona,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to fetch response");
      }

      const assistantMsg: Message = {
        id: "msg_" + Date.now() + "_ai",
        role: "assistant",
        content: data.content,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        sources: data.sources,
      };

      const finalThread = {
        ...updatedThread,
        messages: [...updatedMessages, assistantMsg],
      };

      const stateWithAi = nextThreadsState.map((t) => (t.id === targetThread!.id ? finalThread : t));
      saveThreads(stateWithAi);
    } catch (err: any) {
      console.error(err);
      const errorMsg: Message = {
        id: "msg_" + Date.now() + "_err",
        role: "assistant",
        content:
          targetThread.language === "ha"
            ? `⚠️ Yi hakuri, an sami kuskure wajen hadawa da uwar garken Hikima AI: ${err.message || "Kuskuren sadarwa"}.`
            : `⚠️ Apologies, an error occurred while reaching Hikima AI services: ${err.message || "Network issue"}.`,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      const finalThread = {
        ...updatedThread,
        messages: [...updatedMessages, errorMsg],
      };
      const stateWithError = nextThreadsState.map((t) => (t.id === targetThread!.id ? finalThread : t));
      saveThreads(stateWithError);
    } finally {
      setLoading(false);
    }
  };

  // Text-to-Speech vocalize trigger
  const handleVocalize = async (msg: Message) => {
    if (playingMessageId === msg.id) {
      // Pause
      audioRef.current?.pause();
      setPlayingMessageId(null);
      return;
    }

    if (msg.audioUrl) {
      // Audio already cached
      playAudio(msg.id, msg.audioUrl);
      return;
    }

    setTtsLoadingId(msg.id);
    try {
      const response = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: msg.content.replace(/[#*`_⚠️]/g, ""), // Clean markdown characters for voice synthesis
          voice: ttsVoice,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to vocalize text");
      }

      if (data.isFallback) {
        // Speak using browser SpeechSynthesis fallback
        if (typeof window !== "undefined" && window.speechSynthesis) {
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(data.textToSpeak);
          
          if (currentThread?.language === "ha" || selectedLanguage === "ha") {
            utterance.lang = "ha-NG";
          } else {
            utterance.lang = "en-US";
          }

          // Set playing state
          setPlayingMessageId(msg.id);
          utterance.onend = () => {
            setPlayingMessageId(null);
          };
          utterance.onerror = () => {
            setPlayingMessageId(null);
          };
          
          window.speechSynthesis.speak(utterance);
        } else {
          throw new Error("Local speech synthesis not supported in this browser");
        }
        return;
      }

      // Cache audio url in the state
      const updatedThreads = threads.map((t) => {
        if (t.id === currentThreadId) {
          return {
            ...t,
            messages: t.messages.map((m) => (m.id === msg.id ? { ...m, audioUrl: data.audio } : m)),
          };
        }
        return t;
      });
      saveThreads(updatedThreads);

      playAudio(msg.id, data.audio);
    } catch (err) {
      console.error(err);
      alert(currentThread?.language === "ha" ? "An kasa sauya rubutu zuwa sauti" : "Could not synthesize audio response");
    } finally {
      setTtsLoadingId(null);
    }
  };

  const playAudio = (msgId: string, audioDataUrl: string) => {
    if (audioRef.current) {
      audioRef.current.pause();
    }

    const audio = new Audio(audioDataUrl);
    audioRef.current = audio;
    audio.play();
    setPlayingMessageId(msgId);

    audio.onended = () => {
      setPlayingMessageId(null);
    };
  };

  const handleCopyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };



  const activePersonaInfo = PERSONAS.find((p) => p.id === (currentThread?.persona || selectedPersona))!;

  return (
    <div id="app_root" className="flex h-screen w-full overflow-hidden bg-slate-50 font-sans text-slate-800 antialiased">
      {/* Sidebar (Desktop & Mobile Drawer) */}
      <AnimatePresence>
        {(isSidebarOpen || window.innerWidth >= 1024) && (
          <motion.aside
            initial={{ x: -280, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -280, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-200/80 bg-white/95 backdrop-blur-md lg:static lg:z-0 lg:bg-white`}
          >
            {/* Header / Brand */}
            <div className="flex h-16 items-center justify-between px-5 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-between rounded-xl bg-blue-600 p-2 text-white shadow-md shadow-blue-500/10">
                  <Sparkles className="h-5 w-5 animate-pulse" />
                </div>
                <div>
                  <h1 className="font-display font-bold text-lg tracking-tight text-slate-900">Hikima AI</h1>
                  <p className="text-[10px] font-mono text-slate-400">V3.1 PRO ACTIVE</p>
                </div>
              </div>
              <button
                onClick={() => setIsSidebarOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-50 hover:text-slate-600 lg:hidden"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Workspaces Section */}
            <div className="px-4 pt-4 pb-1 space-y-1.5">
              <label className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                {selectedLanguage === "ha" ? "ZAUREN AIKI" : "WORKSPACES"}
              </label>
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 border border-slate-200/50">
                <button
                  onClick={() => setActiveView("chat")}
                  className={`rounded-lg py-1.5 text-[10px] font-bold text-center transition-all cursor-pointer ${
                    activeView === "chat"
                      ? "bg-blue-600 text-white shadow-sm"
                      : "text-slate-600 hover:text-slate-800"
                  }`}
                >
                  💬 {selectedLanguage === "ha" ? "Hira" : "Chat"}
                </button>
                <button
                  onClick={() => {
                    setActiveView("research");
                    setIsSidebarOpen(false);
                  }}
                  className={`rounded-lg py-1.5 text-[10px] font-bold text-center transition-all cursor-pointer ${
                    activeView === "research"
                      ? "bg-blue-600 text-white shadow-sm"
                      : "text-slate-600 hover:text-slate-800"
                  }`}
                >
                  🔬 {selectedLanguage === "ha" ? "Bincike" : "Research"}
                </button>
              </div>
            </div>

            {/* Quick Action: New Thread */}
            <div className="p-4 pt-2">
              <button
                onClick={() => handleCreateNewThread()}
                className="flex w-full items-center justify-between rounded-xl bg-blue-600 px-4 py-3 text-sm font-medium text-white shadow-md shadow-blue-600/10 transition-all duration-200 hover:bg-blue-700 hover:shadow-lg active:scale-98"
              >
                <span className="flex items-center gap-2">
                  <Plus className="h-4 w-4" />
                  {selectedLanguage === "ha" ? "Sabuwar Tattaunawa" : "New Chat"}
                </span>
                <span className="rounded bg-white/20 px-1.5 py-0.5 text-[10px]">⌥N</span>
              </button>
            </div>

            {/* Thread History List */}
            <div className="flex-1 overflow-y-auto px-3 py-1 space-y-1">
              <div className="flex items-center justify-between px-2 py-1 text-xs font-semibold text-slate-400">
                <span>{selectedLanguage === "ha" ? "TARIHIN TATTAUNAWA" : "CHAT RECENT HISTORY"}</span>
                {threads.length > 0 && (
                  <button
                    onClick={handleClearAllThreads}
                    className="rounded p-1 hover:bg-slate-100 hover:text-rose-500"
                    title={selectedLanguage === "ha" ? "Goge Duka" : "Clear all chats"}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {threads.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
                  <MessageSquare className="h-8 w-8 text-slate-300 stroke-1 mb-2" />
                  <p className="text-xs text-slate-400">
                    {selectedLanguage === "ha" ? "Babu tattaunawa tukuna. Fara tattaunawa yanzu!" : "No chats yet. Write a prompt to begin!"}
                  </p>
                </div>
              ) : (
                threads.map((t) => {
                  const isActive = t.id === currentThreadId;
                  const personaObj = PERSONAS.find((p) => p.id === t.persona);
                  return (
                    <div
                      key={t.id}
                      onClick={() => {
                        setCurrentThreadId(t.id);
                        setIsSidebarOpen(false);
                      }}
                      className={`group flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm cursor-pointer transition-all ${
                        isActive
                          ? "bg-slate-100 text-slate-900 font-medium"
                          : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <span className={`h-2 w-2 rounded-full ${personaObj?.color || "bg-blue-500"}`} />
                        <span className="truncate pr-2">{t.title}</span>
                      </div>
                      <button
                        onClick={(e) => handleDeleteThread(t.id, e)}
                        className="opacity-0 group-hover:opacity-100 rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-rose-500 transition-all"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            {/* Sidebar Footer */}
            <div className="p-4 border-t border-slate-100 bg-slate-50/50 space-y-3">
              {/* Premium / Upgrade Section */}
              {isPremium ? (
                <div
                  onClick={() => setShowUpgradeModal(true)}
                  className="group relative overflow-hidden rounded-xl bg-gradient-to-br from-amber-500 to-yellow-600 p-3 text-white shadow-md shadow-amber-500/10 hover:shadow-lg cursor-pointer transition-all duration-300"
                >
                  <div className="absolute right-[-10px] top-[-10px] opacity-10 group-hover:scale-110 transition-all">
                    <Crown className="h-16 w-16" />
                  </div>
                  <div className="flex items-center gap-2">
                    <Crown className="h-4.5 w-4.5 text-amber-100 animate-bounce" />
                    <div>
                      <p className="font-bold text-xs tracking-tight">{selectedLanguage === "ha" ? "Hikima Pro: Kun riga kun shiga!" : "Hikima Pro: Activated!"}</p>
                      <p className="text-[10px] text-amber-100 font-normal">
                        {selectedLanguage === "ha" ? "Babu Iyaka & Karin gudu" : "Unlimited Quotas & Priority Speed"}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  onClick={() => setShowUpgradeModal(true)}
                  className="group relative overflow-hidden rounded-xl border border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50/70 p-3 hover:border-amber-300 cursor-pointer transition-all duration-300 shadow-sm"
                >
                  <div className="absolute right-[-8px] top-[-8px] text-amber-500/10 group-hover:scale-110 transition-all">
                    <Crown className="h-14 w-14" />
                  </div>
                  <div className="flex items-start gap-2.5">
                    <div className="flex h-7.5 w-7.5 shrink-0 items-center justify-center rounded-lg bg-amber-500 text-white shadow-sm">
                      <Crown className="h-4 w-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-800 tracking-tight">
                        {selectedLanguage === "ha" ? "Girma zuwa Hikima Pro" : "Upgrade to Hikima Pro"}
                      </h4>
                      <p className="text-[10px] text-slate-500 mt-0.5 leading-tight">
                        {selectedLanguage === "ha" ? "Kawarda dukkan iyaka, karin sauri" : "Unlock 100% Unlimited AI & Speed"}
                      </p>
                      <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-amber-700 bg-amber-100/60 rounded px-1 mt-1.5">
                        {selectedLanguage === "ha" ? "Girma Yanzu 👑" : "Upgrade Now 👑"}
                      </span>
                    </div>
                  </div>
                </div>
              )}



              <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
                <span>LOCAL TIME: 2026</span>
                <span className="flex items-center gap-1">
                  Made with <Heart className="h-3 w-3 text-rose-500 fill-rose-500 animate-pulse" />
                </span>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main Content Pane */}
      {activeView === "research" ? (
        <DeepResearch
          language={selectedLanguage}
          onOpenSidebar={() => setIsSidebarOpen(true)}
        />
      ) : (
        <main className="flex flex-1 flex-col overflow-hidden bg-white">
        {/* Top bar header */}
        <header className="flex h-16 items-center justify-between border-b border-slate-100 px-5 bg-white/80 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="rounded-xl p-2 text-slate-500 hover:bg-slate-50 active:scale-95 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Current Active Configuration Indicators */}
            <div className="flex items-center gap-2.5">
              <span className={`flex h-8.5 w-8.5 items-center justify-center rounded-xl font-bold text-xs ${activePersonaInfo.color}`}>
                {activePersonaInfo.nameHa[0]}
              </span>
              <div>
                <div className="flex items-center gap-1.5">
                  <h2 className="font-display font-bold text-sm text-slate-900">
                    {selectedLanguage === "ha" ? activePersonaInfo.nameHa : activePersonaInfo.nameEn}
                  </h2>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-500 font-medium">
                    {currentThread ? (currentThread.model === "gemini-3.1-pro-preview" ? "Pro 3.1" : "Flash 3.5") : (selectedModel === "gemini-3.1-pro-preview" ? "Pro 3.1" : "Flash 3.5")}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400">
                  {selectedLanguage === "ha" ? activePersonaInfo.titleHa : activePersonaInfo.titleEn}
                </p>
              </div>
            </div>
          </div>

          {/* Quick controls on header */}
          <div className="flex items-center gap-2">
            {/* Lang toggle */}
            <div className="flex items-center rounded-xl bg-slate-100 p-1">
              <button
                onClick={() => setSelectedLanguage("auto")}
                className={`rounded-lg px-2 py-1 text-xs font-medium transition-all ${
                  selectedLanguage === "auto" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-800"
                }`}
                title="Bilingual / Auto Detect"
              >
                Auto
              </button>
              <button
                onClick={() => setSelectedLanguage("ha")}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-all ${
                  selectedLanguage === "ha" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-800"
                }`}
              >
                HA
              </button>
              <button
                onClick={() => setSelectedLanguage("en")}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-all ${
                  selectedLanguage === "en" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-800"
                }`}
              >
                EN
              </button>
            </div>

            {/* TTS Voice Selector */}
            <select
              value={ttsVoice}
              onChange={(e: any) => setTtsVoice(e.target.value)}
              className="hidden sm:block rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 focus:outline-none"
              title="Sautin Hikima AI (Voice Selection)"
            >
              <option value="Zephyr">Zephyr (Mono)</option>
              <option value="Kore">Kore (Sharp)</option>
              <option value="Puck">Puck (Soft)</option>
              <option value="Charon">Charon (Deep)</option>
              <option value="Fenrir">Fenrir (Warm)</option>
            </select>
          </div>
        </header>

        {/* Chat message list pane */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
          {!currentThread || currentThread.messages.length === 0 ? (
            /* Launcher / Beautiful Blank State */
            <div className="mx-auto max-w-2xl pt-4 pb-12">
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="text-center space-y-4"
              >
                <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-xl shadow-blue-500/20">
                  <Sparkles className="h-8 w-8 animate-pulse" />
                </div>
                <div className="space-y-2">
                  <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">
                    {selectedLanguage === "ha" ? "Barka da Zuwa Hikima AI" : "Welcome to Hikima AI"}
                  </h2>
                  <p className="mx-auto max-w-lg text-sm text-slate-500 leading-relaxed">
                    {selectedLanguage === "ha"
                      ? "Babban kuma mafi kyawun basirar AI a duniya, wanda aka inganta don tattaunawa, zurfafa tunani, rubuta lambobin kwamfuta, da kuma samar da daddadan sauti da kyawawan hotuna."
                      : "The most robust, intelligent world-class AI assistant, carefully designed for advanced reasoning, coding, literature, live internet search, and creative synthesis."}
                  </p>
                </div>
              </motion.div>

              {/* Configurations Panel on Welcome Screen */}
              <div className="mt-8 grid gap-4 rounded-2xl border border-slate-100 bg-slate-50/50 p-5 md:grid-cols-2">
                {/* Left Side: Persona selector */}
                <div className="space-y-2.5">
                  <label className="text-xs font-bold tracking-wider text-slate-400 uppercase">
                    {selectedLanguage === "ha" ? "ZABI MANYA-MANYA (PERSONAS)" : "SELECT SYSTEM EXPERT PERSONA"}
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {PERSONAS.map((p) => {
                      const isSel = selectedPersona === p.id;
                      return (
                        <button
                          key={p.id}
                          onClick={() => setSelectedPersona(p.id)}
                          className={`flex flex-col items-start gap-1 rounded-xl p-2.5 text-left transition-all ${
                            isSel
                              ? "bg-white text-slate-900 border border-slate-200 shadow-sm"
                              : "border border-transparent text-slate-500 hover:bg-white/55"
                          }`}
                        >
                          <span className={`h-1.5 w-6 rounded-full ${p.color}`} />
                          <span className="font-bold text-xs mt-1">{selectedLanguage === "ha" ? p.nameHa : p.nameEn}</span>
                          <span className="text-[10px] text-slate-400 truncate w-full">
                            {selectedLanguage === "ha" ? p.titleHa : p.titleEn}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Right Side: Models, reasoning options */}
                <div className="space-y-3 flex flex-col justify-between">
                  <div>
                    <label className="text-xs font-bold tracking-wider text-slate-400 uppercase">
                      {selectedLanguage === "ha" ? "TSARIN BASIRA (AI MODEL)" : "INTELLIGENCE ENGINE"}
                    </label>
                    <div className="mt-2.5 flex items-center rounded-xl bg-slate-200/60 p-1">
                      <button
                        onClick={() => setSelectedModel("gemini-3.5-flash")}
                        className={`flex-1 rounded-lg py-1.5 text-xs font-semibold text-center transition-all ${
                          selectedModel === "gemini-3.5-flash" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500"
                        }`}
                      >
                        ⚡ Flash 3.5
                      </button>
                      <button
                        onClick={() => setSelectedModel("gemini-3.1-pro-preview")}
                        className={`flex-1 rounded-lg py-1.5 text-xs font-semibold text-center transition-all ${
                          selectedModel === "gemini-3.1-pro-preview" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500"
                        }`}
                      >
                        🧠 Pro 3.1
                      </button>
                    </div>
                  </div>

                  {/* Switch and parameters toggles */}
                  <div className="space-y-2">
                    {/* Google Search grounding toggle */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Search className="h-3.5 w-3.5 text-blue-500" />
                        <span className="text-xs font-medium text-slate-600">
                          {selectedLanguage === "ha" ? "Binciken Google na Gaske" : "Live Google Grounding"}
                        </span>
                      </div>
                      <button
                        onClick={() => setUseSearch(!useSearch)}
                        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                          useSearch ? "bg-blue-600" : "bg-slate-200"
                        }`}
                      >
                        <span
                          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                            useSearch ? "translate-x-5" : "translate-x-0.75"
                          }`}
                        />
                      </button>
                    </div>

                    {/* Pro 3.1 high reasoning toggle */}
                    {selectedModel === "gemini-3.1-pro-preview" && (
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <Brain className="h-3.5 w-3.5 text-indigo-500" />
                          <span className="text-xs font-medium text-slate-600">
                            {selectedLanguage === "ha" ? "Zurfafa Tunanin Kwararru" : "Pro High Thinking Mode"}
                          </span>
                        </div>
                        <button
                          onClick={() => setUseThinking(!useThinking)}
                          className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                            useThinking ? "bg-indigo-600" : "bg-slate-200"
                          }`}
                        >
                          <span
                            className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                              useThinking ? "translate-x-5" : "translate-x-0.75"
                            }`}
                          />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Suggestions Section */}
              <div className="mt-8 space-y-3">
                <h4 className="text-xs font-bold tracking-wider text-slate-400 uppercase text-center">
                  {selectedLanguage === "ha" ? "SHAWARWARIN TAMBAYA" : "PROMPT INSPIRATIONS & IDEAS"}
                </h4>
                <div className="grid gap-3 sm:grid-cols-2">
                  {SUGGESTIONS.map((s, i) => {
                    const SvgIcon = s.icon;
                    const text = selectedLanguage === "ha" ? s.ha : s.en;
                    return (
                      <button
                        key={i}
                        onClick={() => handleSendMessage(text)}
                        className="flex items-start gap-3 rounded-xl border border-slate-100 bg-white p-3 text-left text-xs text-slate-600 transition-all hover:border-slate-200 hover:bg-slate-50/50 hover:shadow-sm"
                      >
                        <span className={`rounded-lg p-1.5 ${s.color}`}>
                          <SvgIcon className="h-4 w-4" />
                        </span>
                        <span className="line-clamp-2 leading-relaxed">{text}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            /* Stream of Messages */
            <div className="mx-auto max-w-3xl space-y-6 pb-20">
              {currentThread.messages.map((m) => {
                const isUser = m.role === "user";
                const personaObj = PERSONAS.find((p) => p.id === currentThread.persona);
                return (
                  <motion.div
                    key={m.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex items-start gap-3.5 ${isUser ? "flex-row-reverse" : ""}`}
                  >
                    {/* Avatar icon */}
                    {isUser ? (
                      <div className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl bg-slate-200 font-bold text-xs text-slate-700 shadow-sm">
                        U
                      </div>
                    ) : (
                      <div
                        className={`flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl font-bold text-xs shadow-sm ${
                          personaObj?.color || "bg-blue-500 text-white"
                        }`}
                      >
                        {personaObj?.nameHa[0] || "H"}
                      </div>
                    )}

                    {/* Chat Bubble card */}
                    <div className="flex flex-col max-w-[85%] space-y-1">
                      <div
                        className={`rounded-2xl px-4 py-3 leading-relaxed text-sm ${
                          isUser
                            ? "bg-slate-100 text-slate-800"
                            : "bg-white border border-slate-100 shadow-sm text-slate-800"
                        }`}
                      >
                        {/* Render attached media thumbnail or player */}
                        {m.image && (
                          <div className="mb-2.5 rounded-xl overflow-hidden border border-slate-200/60 max-w-sm bg-slate-50/50 p-1 select-none">
                            {m.image.startsWith("data:audio/") ? (
                              <audio src={m.image} controls className="w-full h-11" />
                            ) : m.image.startsWith("data:video/") ? (
                              <video src={m.image} controls className="w-full max-h-48 rounded-lg" />
                            ) : (
                              <img src={m.image} alt="uploaded media attachment" className="w-full max-h-48 object-cover rounded-lg" />
                            )}
                          </div>
                        )}

                        {/* Render attached document pill */}
                        {m.fileName && (
                          <div className="mb-2.5 flex items-center gap-2 rounded-lg bg-blue-50 border border-blue-100 px-3 py-2 text-xs text-blue-700">
                            <FileText className="h-4.5 w-4.5 text-blue-500" />
                            <div className="min-w-0">
                              <p className="font-semibold truncate">{m.fileName}</p>
                              <p className="text-[10px] text-blue-400 font-mono uppercase">{currentThread?.language === "ha" ? "An Daura Fayil" : "Document Attached"}</p>
                            </div>
                          </div>
                        )}

                        {/* Display message content */}
                        <div className="whitespace-pre-wrap selection:bg-blue-100">{m.content}</div>

                        {/* Search grounding sources visual cards */}
                        {!isUser && m.sources && m.sources.length > 0 && (
                          <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
                            <p className="text-[10px] font-bold tracking-wider text-slate-400 flex items-center gap-1">
                              <Search className="h-3 w-3 text-blue-500" />
                              {currentThread.language === "ha" ? "MAJYUYIN INFORMARE" : "VERIFIED SOURCES GROUNDING"}
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {m.sources.map((src, idx) => (
                                <a
                                  key={idx}
                                  href={src.uri}
                                  target="_blank"
                                  referrerPolicy="no-referrer"
                                  className="inline-flex items-center gap-1 rounded bg-slate-50 border border-slate-200/70 px-2 py-0.5 text-[10px] text-blue-600 font-medium hover:bg-blue-50 hover:border-blue-200 transition-all max-w-xs truncate"
                                >
                                  {src.title}
                                  <ChevronRight className="h-2 w-2" />
                                </a>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Control items below assistant chat bubbles */}
                      {!isUser && (
                        <div className="flex items-center gap-2 px-1 text-slate-400">
                          {/* Vocalization trigger button */}
                          <button
                            onClick={() => handleVocalize(m)}
                            disabled={ttsLoadingId === m.id}
                            className={`flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition-all hover:bg-slate-100 ${
                              playingMessageId === m.id ? "text-blue-600 bg-blue-50" : "hover:text-slate-600"
                            }`}
                          >
                            {ttsLoadingId === m.id ? (
                              <RefreshCw className="h-3.5 w-3.5 animate-spin text-blue-500" />
                            ) : playingMessageId === m.id ? (
                              <VolumeX className="h-3.5 w-3.5 animate-pulse" />
                            ) : (
                              <Volume2 className="h-3.5 w-3.5" />
                            )}
                            <span className="text-[10px]">
                              {playingMessageId === m.id
                                ? currentThread.language === "ha"
                                  ? "Katsalandan"
                                  : "Stop"
                                : currentThread.language === "ha"
                                  ? "Saurara"
                                  : "Listen"}
                            </span>
                          </button>

                          {/* Copy button */}
                          <button
                            onClick={() => handleCopyText(m.content, m.id)}
                            className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition-all hover:bg-slate-100 hover:text-slate-600"
                          >
                            {copiedId === m.id ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                            <span className="text-[10px]">
                              {copiedId === m.id
                                ? currentThread.language === "ha"
                                  ? "An Kwafi"
                                  : "Copied"
                                : currentThread.language === "ha"
                                  ? "Kwafi"
                                  : "Copy"}
                            </span>
                          </button>

                          <span className="text-[10px] ml-auto">{m.timestamp}</span>
                        </div>
                      )}

                      {isUser && (
                        <div className="flex items-center justify-end px-1 text-slate-400">
                          <span className="text-[10px]">{m.timestamp}</span>
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })}

              {/* Loader Typing State */}
              {loading && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-start gap-3.5">
                  <div className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white font-bold text-xs animate-pulse">
                    {activePersonaInfo.nameHa[0]}
                  </div>
                  <div className="flex flex-col space-y-1.5 max-w-[85%]">
                    <div className="rounded-2xl px-4 py-3 bg-white border border-slate-100 shadow-sm flex items-center gap-1.5">
                      <div className="h-2 w-2 rounded-full bg-slate-400 animate-bounce [animation-delay:-0.3s]" />
                      <div className="h-2 w-2 rounded-full bg-slate-400 animate-bounce [animation-delay:-0.15s]" />
                      <div className="h-2 w-2 rounded-full bg-slate-400 animate-bounce" />
                    </div>
                    {/* Visual warning of reasoning delay */}
                    {currentThread?.useThinking && currentThread.model === "gemini-3.1-pro-preview" && (
                      <p className="text-[10px] text-indigo-500 font-mono italic animate-pulse-slow">
                        ⚡ {currentThread.language === "ha" ? "Tunanin Hikima AI mai zurfi yana aiki..." : "Hikima AI Deep Thinking and Reasoning in progress..."}
                      </p>
                    )}
                  </div>
                </motion.div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Bottom controls & Message input bar */}
        <footer className="border-t border-slate-100 p-4 bg-white/75 backdrop-blur-md">
          <div className="mx-auto max-w-3xl space-y-3">
            {currentThread && (
              /* Miniature inline controls overlay during active thread */
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 bg-slate-50 border border-slate-200/50 rounded-xl px-3 py-1.5">
                <span className="font-semibold text-slate-400">ACTIVE:</span>
                <span className="flex items-center gap-1">
                  <Brain className="h-3 w-3 text-indigo-500" />
                  {currentThread.model === "gemini-3.1-pro-preview" ? "Hikima 3.1 Pro (Reasoning)" : "Hikima 3.5 Flash (Snappy)"}
                </span>
                {currentThread.useSearch && (
                  <span className="flex items-center gap-1 text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">
                    <Search className="h-3 w-3" />
                    Google Search
                  </span>
                )}
                {currentThread.useThinking && currentThread.model === "gemini-3.1-pro-preview" && (
                  <span className="flex items-center gap-1 text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">
                    <Brain className="h-3 w-3" />
                    Thinking HIGH
                  </span>
                )}
              </div>
            )}

            {/* Hidden native input fields for attachments */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".txt,.md,.json,.pdf,.js,.ts,.html,.css,.csv"
              className="hidden"
            />
            <input
              type="file"
              ref={imageInputRef}
              onChange={(e) => handleMediaChange("image", e)}
              accept="image/*"
              className="hidden"
            />
            <input
              type="file"
              ref={videoInputRef}
              onChange={(e) => handleMediaChange("video", e)}
              accept="video/*"
              className="hidden"
            />
            <input
              type="file"
              ref={audioInputRef}
              onChange={(e) => handleMediaChange("audio", e)}
              accept="audio/*"
              className="hidden"
            />

            {/* Attachment Preview Panel */}
            {(attachedFile || attachedMedia) && (
              <div className="flex flex-wrap items-center gap-2 border border-slate-200/60 bg-slate-50/80 p-2 rounded-xl mb-2 relative z-10 animate-fade-in mx-1">
                {attachedFile && (
                  <div className="flex items-center gap-2 rounded-lg bg-blue-100/70 border border-blue-200 px-2.5 py-1.5 text-xs text-blue-700 animate-scale-in">
                    <FileText className="h-4 w-4 shrink-0" />
                    <span className="font-semibold truncate max-w-[200px]">{attachedFile.name}</span>
                    <button
                      onClick={() => setAttachedFile(null)}
                      className="rounded-full p-0.5 hover:bg-blue-200 text-blue-500 hover:text-blue-700 active:scale-90 transition-all shrink-0"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                )}
                {attachedMedia && (
                  <div className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs animate-scale-in ${
                    attachedMedia.type === "image" 
                      ? "bg-emerald-100/70 border-emerald-200 text-emerald-700" 
                      : attachedMedia.type === "video" 
                      ? "bg-amber-100/70 border-amber-200 text-amber-700" 
                      : "bg-purple-100/70 border-purple-200 text-purple-700"
                  }`}>
                    {attachedMedia.type === "image" ? (
                      <Image className="h-4 w-4 shrink-0" />
                    ) : attachedMedia.type === "video" ? (
                      <Video className="h-4 w-4 shrink-0" />
                    ) : (
                      <Music className="h-4 w-4 shrink-0" />
                    )}
                    <span className="font-semibold truncate max-w-[200px]">{attachedMedia.name}</span>
                    <button
                      onClick={() => setAttachedMedia(null)}
                      className={`rounded-full p-0.5 active:scale-90 transition-all shrink-0 ${
                        attachedMedia.type === "image" 
                          ? "hover:bg-emerald-200 text-emerald-500 hover:text-emerald-700" 
                          : attachedMedia.type === "video" 
                          ? "hover:bg-amber-200 text-amber-500 hover:text-amber-700" 
                          : "hover:bg-purple-200 text-purple-500 hover:text-purple-700"
                      }`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Main Input Form */}
            <div className="relative flex items-end gap-2 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-md focus-within:border-blue-500/80 focus-within:ring-2 focus-within:ring-blue-500/5 transition-all">
              
              {/* Popover Attachment Menu */}
              <AnimatePresence>
                {showAttachMenu && (
                  <>
                    {/* Backdrop to close the menu */}
                    <div 
                      className="fixed inset-0 z-30" 
                      onClick={() => setShowAttachMenu(false)}
                    />
                    <motion.div
                      initial={{ opacity: 0, y: 12, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 12, scale: 0.95 }}
                      className="absolute bottom-16 left-2 z-40 w-52 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-xl"
                    >
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2.5 pb-2 border-b border-slate-100 mb-1.5 select-none">
                        {selectedLanguage === "ha" ? "Zabi abun daura" : "Select attachment type"}
                      </p>
                      <div className="space-y-1">
                        {/* Image option */}
                        <button
                          onClick={() => {
                            imageInputRef.current?.click();
                            setShowAttachMenu(false);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
                        >
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600 shrink-0">
                            <Image className="h-4 w-4" />
                          </span>
                          <span className="truncate">{selectedLanguage === "ha" ? "Hoto (Photo)" : "Photo / Image"}</span>
                        </button>

                        {/* Video option */}
                        <button
                          onClick={() => {
                            videoInputRef.current?.click();
                            setShowAttachMenu(false);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-xs font-semibold text-slate-700 hover:bg-amber-50 hover:text-amber-700 transition-colors"
                        >
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-100 text-amber-600 shrink-0">
                            <Video className="h-4 w-4" />
                          </span>
                          <span className="truncate">{selectedLanguage === "ha" ? "Bidiyo (Video)" : "Video"}</span>
                        </button>

                        {/* Audio option */}
                        <button
                          onClick={() => {
                            audioInputRef.current?.click();
                            setShowAttachMenu(false);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-xs font-semibold text-slate-700 hover:bg-purple-50 hover:text-purple-700 transition-colors"
                        >
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-purple-100 text-purple-600 shrink-0">
                            <Music className="h-4 w-4" />
                          </span>
                          <span className="truncate">{selectedLanguage === "ha" ? "Sauti / Odio" : "Audio / Sound"}</span>
                        </button>

                        {/* Document option */}
                        <button
                          onClick={() => {
                            fileInputRef.current?.click();
                            setShowAttachMenu(false);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition-colors"
                        >
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-100 text-blue-600 shrink-0">
                            <FileText className="h-4 w-4" />
                          </span>
                          <span className="truncate">{selectedLanguage === "ha" ? "Takarda (Document)" : "Document / Text"}</span>
                        </button>
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>

              {/* Plus Button toggles the Attachment Popover Menu */}
              <button
                onClick={() => setShowAttachMenu(!showAttachMenu)}
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-all active:scale-95 ${
                  showAttachMenu 
                    ? "bg-slate-200 text-blue-600 border-slate-300" 
                    : "border-slate-100 bg-slate-50 hover:bg-slate-100 hover:text-blue-600 text-slate-500"
                }`}
                title={selectedLanguage === "ha" ? "Dauki Fayil" : "Attach File"}
              >
                <Plus className={`h-5.5 w-5.5 transition-transform duration-200 ${showAttachMenu ? "rotate-45 text-blue-600" : ""}`} />
              </button>

              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                placeholder={
                  selectedLanguage === "ha"
                    ? "Rubuta tambayarku ga Hikima AI anan..."
                    : "Ask Hikima AI anything..."
                }
                rows={1}
                className="flex-1 max-h-32 min-h-11 resize-none bg-transparent px-2.5 py-2.5 text-sm font-normal text-slate-800 focus:outline-none"
              />

              <button
                onClick={() => handleSendMessage()}
                disabled={!input.trim() || loading}
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow-md transition-all duration-200 ${
                  input.trim() && !loading
                    ? "bg-blue-600 hover:bg-blue-700 hover:shadow-lg active:scale-95"
                    : "bg-slate-100 text-slate-300 shadow-none cursor-not-allowed"
                }`}
              >
                <Send className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* System warning and guidance */}
            <p className="text-center text-[10px] text-slate-400">
              Hikima AI can formulate errors, check information carefully. Powered securely by Hikima 3.1 Pro high thinking.
            </p>
          </div>
        </footer>
      </main>
      )}

      {/* Modern Creative Text-To-Image modal container */}
      <AnimatePresence>
        {false && (
          <div className="hidden" />
        )}

        {/* Hikima Premium Upgrade Modal */}
        {showUpgradeModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              className="relative flex flex-col w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl border border-amber-100"
            >
              {/* Premium Modal Banner */}
              <div className="relative bg-gradient-to-r from-amber-500 via-orange-500 to-yellow-600 p-6 text-white overflow-hidden shrink-0">
                <div className="absolute right-[-20px] bottom-[-20px] opacity-15">
                  <Crown className="h-44 w-44 rotate-12" />
                </div>
                <button
                  onClick={() => {
                    setShowUpgradeModal(false);
                    setPaymentSuccess(false);
                  }}
                  className="absolute right-4 top-4 rounded-full bg-white/10 p-1.5 text-white hover:bg-white/20 transition-all"
                >
                  <X className="h-4 w-4" />
                </button>
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm text-yellow-200 shadow-inner">
                    <Crown className="h-7 w-7 animate-pulse" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold tracking-widest bg-yellow-400 text-amber-950 px-2 py-0.5 rounded-full">PRO ACTIVE</span>
                    <h3 className="font-display font-black text-xl md:text-2xl tracking-tight mt-1">
                      {selectedLanguage === "ha" ? "Girma zuwa Hikima Premium Pro" : "Upgrade to Hikima Premium Pro"}
                    </h3>
                  </div>
                </div>
              </div>

              {/* Tab Selector Controls */}
              <div className="flex border-b border-slate-100 bg-slate-50/50 p-2 text-xs font-semibold">
                <button
                  onClick={() => setUpgradeTab("features")}
                  className={`flex-1 rounded-xl py-2.5 text-center transition-all cursor-pointer ${
                    upgradeTab === "features" ? "bg-white text-amber-700 shadow-sm border border-amber-100" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  🌟 {selectedLanguage === "ha" ? "Siffofin Zinariya" : "Golden Features"}
                </button>
                <button
                  onClick={() => setUpgradeTab("checkout")}
                  className={`flex-1 rounded-xl py-2.5 text-center transition-all cursor-pointer ${
                    upgradeTab === "checkout" ? "bg-white text-amber-700 shadow-sm border border-amber-100" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  💳 {selectedLanguage === "ha" ? "Biyan Kuɗi (Checkout)" : "Simulated Checkout"}
                </button>
                <button
                  onClick={() => setUpgradeTab("dev_info")}
                  className={`flex-1 rounded-xl py-2.5 text-center transition-all cursor-pointer ${
                    upgradeTab === "dev_info" ? "bg-white text-indigo-700 shadow-sm border border-indigo-100" : "text-slate-500 hover:text-indigo-800"
                  }`}
                >
                  🛠️ {selectedLanguage === "ha" ? "Domin Maigida (Admin)" : "For Developer (Admin)"}
                </button>
              </div>

              {/* Modal Body Contents */}
              <div className="p-6 overflow-y-auto max-h-[60vh] space-y-5">
                
                {/* TAB 1: FEATURES LIST */}
                {upgradeTab === "features" && (
                  <div className="space-y-4">
                    <p className="text-xs text-slate-500 leading-relaxed text-center">
                      {selectedLanguage === "ha"
                        ? "Hada karfi da Hikima Pro domin kawar da dukkan wani iyaka, samun damar shiga mafi sauri, samar da cikakkun hotuna na gaske, da sauti mai inganci na musamman!"
                        : "Unleash the full speed of Hikima Pro. Say goodbye to fallback curated matching, and hello to real-time custom designs and ultra-fast high-fidelity voices."}
                    </p>

                    {/* Comparison Box */}
                    <div className="grid md:grid-cols-2 gap-4 mt-2">
                      <div className="rounded-2xl border border-slate-100 bg-slate-50/50 p-4 space-y-3">
                        <h4 className="font-bold text-xs text-slate-500 uppercase tracking-wider">
                          {selectedLanguage === "ha" ? "Tsarin Kyauta (Free)" : "Free Standard"}
                        </h4>
                        <ul className="space-y-2 text-xs text-slate-600">
                          <li className="flex items-center gap-2">
                            <span className="text-rose-500 font-bold">✕</span>
                            <span>{selectedLanguage === "ha" ? "Akwai iyakar yawan amfani" : "Strict API limit constraints"}</span>
                          </li>
                          <li className="flex items-center gap-2">
                            <span className="text-rose-500 font-bold">✕</span>
                            <span>{selectedLanguage === "ha" ? "Hotunan kiyayewa (Fallback Match)" : "Fallback curated images on quota hit"}</span>
                          </li>
                          <li className="flex items-center gap-2">
                            <span className="text-rose-500 font-bold">✕</span>
                            <span>{selectedLanguage === "ha" ? "Sautin murya na gida (Browser TTS)" : "Local device text-to-speech fallback"}</span>
                          </li>
                        </ul>
                      </div>

                      <div className="rounded-2xl border border-amber-100 bg-amber-50/20 p-4 space-y-3 shadow-inner">
                        <h4 className="font-bold text-xs text-amber-700 uppercase tracking-wider flex items-center gap-1.5">
                          <Crown className="h-4 w-4 text-amber-500 animate-pulse" />
                          <span>{selectedLanguage === "ha" ? "Tsarin Pro (Unlimited)" : "Premium Pro"}</span>
                        </h4>
                        <ul className="space-y-2 text-xs text-slate-700">
                          <li className="flex items-center gap-2 font-semibold">
                            <span className="text-emerald-500 font-bold">✓</span>
                            <span>{selectedLanguage === "ha" ? "Babu Iyaka ko kadan (100% Unlimited)" : "100% Unlimited AI generations"}</span>
                          </li>
                          <li className="flex items-center gap-2 font-semibold">
                            <span className="text-emerald-500 font-bold">✓</span>
                            <span>{selectedLanguage === "ha" ? "Zana hotuna live kowane lokaci" : "Instant custom AI image outputs"}</span>
                          </li>
                          <li className="flex items-center gap-2 font-semibold">
                            <span className="text-emerald-500 font-bold">✓</span>
                            <span>{selectedLanguage === "ha" ? "Muryoyin AI masu inganci na musamman" : "Premium cloud-grade text-to-speech"}</span>
                          </li>
                          <li className="flex items-center gap-2 font-semibold">
                            <span className="text-emerald-500 font-bold">✓</span>
                            <span>{selectedLanguage === "ha" ? "Sauri sau 10 fiye da saba" : "Priority server queue routing"}</span>
                          </li>
                        </ul>
                      </div>
                    </div>

                    <div className="flex justify-center pt-2">
                      <button
                        onClick={() => setUpgradeTab("checkout")}
                        className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 px-6 py-3 text-xs font-bold text-white shadow-md shadow-amber-500/10 transition-all active:scale-95 cursor-pointer"
                      >
                        {selectedLanguage === "ha" ? "Ci gaba da Biyan Kuɗi 💳" : "Proceed to Checkout 💳"}
                      </button>
                    </div>
                  </div>
                )}

                {/* TAB 2: INTERACTIVE SIMULATED CHECKOUT */}
                {upgradeTab === "checkout" && (
                  <div className="space-y-4">
                    {paymentSuccess ? (
                      /* Success State View */
                      <motion.div
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="flex flex-col items-center justify-center py-8 text-center space-y-4"
                      >
                        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 shadow-inner">
                          <Check className="h-10 w-10 stroke-[3]" />
                        </div>
                        <div className="space-y-2">
                          <h4 className="font-display font-black text-slate-900 text-lg">
                            {selectedLanguage === "ha" ? "An Gudanar da Nasara! 🎉" : "Upgrade Successful! 🎉"}
                          </h4>
                          <p className="mx-auto max-w-sm text-xs text-slate-500 leading-relaxed">
                            {selectedLanguage === "ha"
                              ? "Muna taya ku murna! Tsarin Pro dinku ya riga ya kunnu yanzu. An goge duk wani iyakar uwar garke, yanzu za ku iya jin dadin mafi sauri kuma mafi kyawun basira!"
                              : "Congratulations! Your Premium Pro status has been activated. All server limits are cleared and priority speed has been fully mapped to your workspace!"}
                          </p>
                        </div>
                        <button
                          onClick={() => {
                            setShowUpgradeModal(false);
                            setPaymentSuccess(false);
                          }}
                          className="rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800 transition-all shadow cursor-pointer"
                        >
                          {selectedLanguage === "ha" ? "Fara Amfani da Pro" : "Start Using Pro Features"}
                        </button>
                      </motion.div>
                    ) : (
                      /* Active Checkout Form */
                      <div className="space-y-4">
                        <div className="text-center">
                          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                            {selectedLanguage === "ha" ? "ZABI TSARIN KUDI" : "SELECT YOUR PLAN"}
                          </h4>
                          <div className="grid grid-cols-2 gap-3 mt-2.5">
                            <div
                              onClick={() => setSelectedPlan("monthly")}
                              className={`rounded-2xl border p-4 text-center cursor-pointer transition-all ${
                                selectedPlan === "monthly"
                                  ? "border-amber-500 bg-amber-500/5 text-amber-900 shadow-sm"
                                  : "border-slate-150 hover:bg-slate-50 text-slate-600"
                              }`}
                            >
                              <p className="text-xs font-bold">{selectedLanguage === "ha" ? "Tsarin Wata-wata" : "Monthly Plan"}</p>
                              <p className="font-display font-black text-xl mt-1">$4.99</p>
                              <p className="text-[10px] text-slate-400 mt-0.5">{selectedLanguage === "ha" ? "A kowane wata" : "Billed monthly"}</p>
                            </div>

                            <div
                              onClick={() => setSelectedPlan("lifetime")}
                              className={`relative rounded-2xl border p-4 text-center cursor-pointer transition-all ${
                                selectedPlan === "lifetime"
                                  ? "border-amber-500 bg-amber-500/5 text-amber-900 shadow-sm"
                                  : "border-slate-150 hover:bg-slate-50 text-slate-600"
                              }`}
                            >
                              <span className="absolute top-[-9px] right-2 rounded-full bg-orange-500 px-1.5 py-0.5 text-[8px] font-bold text-white uppercase">VVIP</span>
                              <p className="text-xs font-bold">{selectedLanguage === "ha" ? "Tsarin Har Abada" : "Lifetime Plan"}</p>
                              <p className="font-display font-black text-xl mt-1">$19.99</p>
                              <p className="text-[10px] text-slate-400 mt-0.5">{selectedLanguage === "ha" ? "Biyan kuɗi sau ɗaya" : "Pay once, own forever"}</p>
                            </div>
                          </div>
                        </div>

                        {/* Interactive billing form fields */}
                        <div className="border-t border-slate-100 pt-4 space-y-3.5">
                          <div className="flex justify-between items-center">
                            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                              {selectedLanguage === "ha" ? "KADIN BIYAN KUDI (CARD DETAILS)" : "CARD DETAILS (SECURE SIMULATION)"}
                            </label>
                            <button
                              type="button"
                              onClick={() => {
                                setCardName("Alamin Wada Usman");
                                setCardNumber("4242 4242 4242 4242");
                                setCardExpiry("12/28");
                                setCardCvv("737");
                              }}
                              className="text-[10px] font-semibold text-amber-600 bg-amber-50 border border-amber-100 rounded px-2 py-0.5 hover:bg-amber-100 transition-all cursor-pointer"
                            >
                              {selectedLanguage === "ha" ? "Cika da Katin Gwaji" : "Autofill Test Card"}
                            </button>
                          </div>

                          <div className="space-y-3">
                            <div className="space-y-1">
                              <span className="text-[10px] text-slate-500 font-bold">{selectedLanguage === "ha" ? "SUNA DA KE KAN KATIN" : "CARDHOLDER NAME"}</span>
                              <input
                                type="text"
                                value={cardName}
                                onChange={(e) => setCardName(e.target.value)}
                                placeholder="Alamin Wada Usman"
                                className="w-full rounded-xl border border-slate-200 p-2.5 text-xs focus:border-amber-500 focus:outline-none"
                              />
                            </div>

                            <div className="space-y-1">
                              <span className="text-[10px] text-slate-500 font-bold">{selectedLanguage === "ha" ? "LAMBAR KATIN (CARD NUMBER)" : "CARD NUMBER"}</span>
                              <div className="relative">
                                <input
                                  type="text"
                                  value={cardNumber}
                                  onChange={(e) => setCardNumber(e.target.value)}
                                  placeholder="4242 4242 4242 4242"
                                  maxLength={19}
                                  className="w-full rounded-xl border border-slate-200 p-2.5 pl-8 text-xs focus:border-amber-500 focus:outline-none font-mono"
                                />
                                <CreditCard className="absolute left-2.5 top-3 h-4.5 w-4.5 text-slate-400" />
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                              <div className="space-y-1">
                                <span className="text-[10px] text-slate-500 font-bold">{selectedLanguage === "ha" ? "RANAR KAREWA" : "EXPIRY"}</span>
                                <input
                                  type="text"
                                  value={cardExpiry}
                                  onChange={(e) => setCardExpiry(e.target.value)}
                                  placeholder="MM/YY"
                                  maxLength={5}
                                  className="w-full rounded-xl border border-slate-200 p-2.5 text-xs focus:border-amber-500 focus:outline-none font-mono text-center"
                                />
                              </div>
                              <div className="space-y-1">
                                <span className="text-[10px] text-slate-500 font-bold">CVV</span>
                                <input
                                  type="password"
                                  value={cardCvv}
                                  onChange={(e) => setCardCvv(e.target.value)}
                                  placeholder="***"
                                  maxLength={3}
                                  className="w-full rounded-xl border border-slate-200 p-2.5 text-xs focus:border-amber-500 focus:outline-none font-mono text-center"
                                />
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={paymentProcessing || !cardName || !cardNumber}
                            onClick={() => {
                              setPaymentProcessing(true);
                              setTimeout(() => {
                                setPaymentProcessing(false);
                                setPaymentSuccess(true);
                                setIsPremium(true);
                                localStorage.setItem("hikima_premium", "true");
                              }, 2000);
                            }}
                            className={`w-full rounded-xl py-3 text-xs font-bold text-white transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer ${
                              paymentProcessing || !cardName || !cardNumber
                                ? "bg-slate-300 cursor-not-allowed"
                                : "bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-105 active:scale-98 shadow-amber-500/10"
                            }`}
                          >
                            {paymentProcessing ? (
                              <>
                                <RefreshCw className="h-4 w-4 animate-spin" />
                                <span>{selectedLanguage === "ha" ? "Ana duba katin ku na banki..." : "Authorizing payment transaction..."}</span>
                              </>
                            ) : (
                              <>
                                <CreditCard className="h-4 w-4" />
                                <span>
                                  {selectedLanguage === "ha"
                                    ? `Biya ${selectedPlan === "monthly" ? "$4.99" : "$19.99"} don Girma Yanzu`
                                    : `Pay ${selectedPlan === "monthly" ? "$4.99" : "$19.99"} and Upgrade Now`}
                                </span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 3: DEVELOPER ADMIN SETUP EXPLANATION */}
                {upgradeTab === "dev_info" && (
                  <div className="space-y-4">
                    <div className="rounded-2xl border border-indigo-100 bg-indigo-50/20 p-4.5 space-y-3">
                      <div className="flex items-center gap-2 text-indigo-800 font-bold text-xs uppercase tracking-wider">
                        <Coins className="h-5 w-5 text-indigo-600 animate-bounce" />
                        <span>Sakon Sirri ga Maigidan Hikima (alaminwadausmab)</span>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">
                        Abokina alaminwadausmab, domin ka fara karɓar kuɗi na gaske daga kowane mai amfani da app ɗinka (misali $5 ko $19) kuma kuɗin su shiga kai-tsaye cikin asusunka na banki a Najeriya ko waje, ga yadda za ka haɗa:
                      </p>

                      <div className="border-t border-indigo-100/50 pt-3.5 space-y-3 text-xs text-slate-600">
                        <div className="space-y-1">
                          <p className="font-bold text-slate-800">1. Hanyar karbar kudi (Payment Gateway):</p>
                          <p className="leading-relaxed">
                            Za ka iya budewa sannan ka yi amfani da <strong>Paystack</strong> ko <strong>Flutterwave</strong> (domin Najeriya & Afirka) ko kuma <strong>Stripe</strong> (domin kasashen waje). Suna samar muku da tsarin karbar kudi mai sauki.
                          </p>
                        </div>

                        <div className="space-y-1">
                          <p className="font-bold text-slate-800">2. Kasonta (Your Commission Share):</p>
                          <p className="leading-relaxed">
                            Kowane kudi da mai amfani ya biya na API ko na subscription zai shigo asusunka na Paystack/Stripe 100% (kyauta ba tare da kowa ya taba maka kasonka ba). Za ka iya cire kudaden zuwa kowane banki na Najeriya (kamar GTBank, Access, etc.) kai-tsaye cikin seconds kadan.
                          </p>
                        </div>

                        <div className="space-y-1">
                          <p className="font-bold text-slate-800">3. Yadda za a saita a asalin uwar garke:</p>
                          <p className="leading-relaxed">
                            A cikin asalin lamba ta <code>server.ts</code>, za ka haɗa <strong>Stripe SDK</strong> ko <strong>Paystack API</strong>. Za ka samar da endpoint na <code>/api/create-checkout-session</code> wanda zai tura mai amfani zuwa shafin biyan kudi na gaske. Bayan sun gama biya, shafin zai turo su da riga-kafi.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start gap-2 text-[11px] text-slate-400 bg-slate-50 p-3 rounded-xl border border-slate-100 leading-relaxed">
                      <Lock className="h-4 w-4 shrink-0 text-slate-400" />
                      <p>
                        Wannan sashen domin gudanarwa ne kawai na mai haɓaka Hikima. Duk kuɗaɗen da aka biya a ɓangaren checkout ɗin simulation ne don gwaji da kuma baje kolin tsarin.
                      </p>
                    </div>
                  </div>
                )}

              </div>

              {/* Modal Footer Controls */}
              <div className="flex justify-between items-center border-t border-slate-100 bg-slate-50 p-4">
                <span className="text-[10px] font-mono text-slate-400">
                  {selectedLanguage === "ha" ? "HIKIMA SECURE BILLING ENGINE" : "HIKIMA SECURE BILLING ENGINE"}
                </span>
                <button
                  onClick={() => {
                    setShowUpgradeModal(false);
                    setPaymentSuccess(false);
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  {selectedLanguage === "ha" ? "Rufe" : "Close"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
