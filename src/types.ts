export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  audioUrl?: string; // Holds generated WAV TTS data URL
  sources?: { title: string; uri: string }[];
  image?: string; // Multimodal image base64
  fileName?: string; // Name of attached document
}

export interface Thread {
  id: string;
  title: string;
  messages: Message[];
  model: string;
  persona: PersonaType;
  language: "auto" | "ha" | "en";
  useSearch: boolean;
  useThinking: boolean;
  createdAt: string;
}

export type PersonaType = "hikima" | "cultural" | "coder" | "creative";

export interface PersonaInfo {
  id: PersonaType;
  nameHa: string;
  nameEn: string;
  titleHa: string;
  titleEn: string;
  descHa: string;
  descEn: string;
  avatar: string; // Icon identifier
  color: string; // Tailwind bg/text classes
}
