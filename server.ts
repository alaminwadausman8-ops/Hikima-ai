import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, ThinkingLevel, Modality, GenerateVideosOperation } from "@google/genai";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

// Environment-aware path resolution working in both ESM (dev) and CJS (prod bundle)
function getPathContext() {
  try {
    if (typeof import.meta !== "undefined" && import.meta.url) {
      const filename = fileURLToPath(import.meta.url);
      return {
        filename,
        dirname: path.dirname(filename)
      };
    }
  } catch (e) {
    // Ignore error and fall back
  }
  const resolvedDir = typeof __dirname !== "undefined" ? __dirname : path.resolve();
  const resolvedFile = typeof __filename !== "undefined" ? __filename : path.join(resolvedDir, "server.ts");
  return {
    filename: resolvedFile,
    dirname: resolvedDir
  };
}

const { filename: __filename, dirname: __dirname } = getPathContext();

const PORT = 3000;

// Lazy initialization of Gemini client
let aiClient: GoogleGenAI | null = null;

function getAIClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is missing. Please configure it in your environment or Secrets panel.");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// Convert 24kHz 16-bit Mono PCM audio to standard playable WAV file
function pcmToWav(pcmBuffer: Buffer, sampleRate: number = 24000): Buffer {
  const numOfChan = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numOfChan * bitsPerSample) / 8;
  const blockAlign = (numOfChan * bitsPerSample) / 8;
  const wavHeader = Buffer.alloc(44);

  // RIFF identifier
  wavHeader.write("RIFF", 0);
  wavHeader.writeUInt32LE(36 + pcmBuffer.length, 4);
  // RIFF type
  wavHeader.write("WAVE", 8);
  // Format chunk identifier
  wavHeader.write("fmt ", 12);
  wavHeader.writeUInt32LE(16, 16);
  // Sample format (1 is PCM)
  wavHeader.writeUInt16LE(1, 20);
  // Channel count
  wavHeader.writeUInt16LE(numOfChan, 22);
  // Sample rate
  wavHeader.writeUInt32LE(sampleRate, 24);
  // Byte rate
  wavHeader.writeUInt32LE(byteRate, 28);
  // Block align
  wavHeader.writeUInt16LE(blockAlign, 32);
  // Bits per sample
  wavHeader.writeUInt16LE(bitsPerSample, 34);
  // Data chunk identifier
  wavHeader.write("data", 36);
  wavHeader.writeUInt32LE(pcmBuffer.length, 40);

  return Buffer.concat([wavHeader, pcmBuffer]);
}

async function startServer() {
  const app = express();
  
  // Middleware
  app.use(express.json({ limit: "20mb" }));

  // API: Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", time: new Date().toISOString() });
  });

  // API: Chat response
  app.post("/api/chat", async (req, res) => {
    try {
      const { messages, model, useSearch, useThinking, language, persona } = req.body;
      const ai = getAIClient();

      const selectedModel = model || "gemini-3.5-flash";
      const selectedLanguage = language || "auto";

      // Build system instruction based on selected language and persona
      let languageInstruction = "";
      if (selectedLanguage === "ha") {
        languageInstruction = "You must respond exclusively in beautiful, standard, and highly respected Hausa (Yaren Hausa). If technical or modern terms are used, explain them beautifully and simply in Hausa. Maintain a respectful, welcoming, and warm tone.";
      } else if (selectedLanguage === "en") {
        languageInstruction = "You must respond exclusively in articulate, elegant, and professional English. Keep your language clear, grammatically flawless, and intellectually rigorous.";
      } else {
        languageInstruction = "You are fully bilingual. Detect the user's language and respond using the same language. If they speak Hausa, use warm, respectful, standard Hausa. If they speak English, use professional, elegant English. Feel free to use appropriate greetings in either language.";
      }

      let personaInstruction = "";
      if (persona === "cultural") {
        personaInstruction = "Your persona is 'Malami' (Cultural & Wisdom Guide). You specialize in rich wisdom, history, cultural stories, and deep knowledge of the Hausa heritage and global history. Speak with deep patience, storytelling elements, and proverbial wisdom.";
      } else if (persona === "coder") {
        personaInstruction = "Your persona is 'Gwanin Lambobi' (Tech & Coding Wizard). You are a highly professional software engineer and systems architect. When requested, write clear, modular, well-documented, and modern code. Always explain your logic cleanly.";
      } else if (persona === "creative") {
        personaInstruction = "Your persona is 'Marubuci' (Creative Storyteller & Poet). You write beautifully evocative poetry, stories, speeches, and essays, capturing human emotions and vivid imagery with grace.";
      } else {
        personaInstruction = "Your persona is 'Hikima' (The Universal Sage). You are a highly balanced, intelligent, and helpful general assistant capable of reasoning through science, mathematics, literature, daily tasks, and general knowledge with outstanding clarity.";
      }

      const systemInstruction = `You are Hikima AI, widely considered the most advanced and intelligent AI assistant in the world, dedicated to delivering pristine guidance.
${languageInstruction}
${personaInstruction}
Always ensure your responses are perfectly structured, engaging, and directly helpful, avoiding redundant prefixes.`;

      // Build tools array
      const tools: any[] = [];
      if (useSearch) {
        tools.push({ googleSearch: {} });
      }

      // Configure prompt contents
      // Translate client's chat history into parts or contents
      const contents = messages.map((m: any) => {
        const parts: any[] = [{ text: m.content || "" }];
        if (m.image) {
          const match = m.image.match(/^data:([^;]+);base64,(.+)$/);
          if (match) {
            parts.push({
              inlineData: {
                mimeType: match[1],
                data: match[2]
              }
            });
          }
        }
        return {
          role: m.role === "assistant" ? "model" : "user",
          parts
        };
      });

      // Set up config
      const config: any = {
        systemInstruction,
      };

      if (tools.length > 0) {
        config.tools = tools;
      }

      // Set up thinking level if applicable
      if (useThinking && selectedModel === "gemini-3.1-pro-preview") {
        config.thinkingConfig = {
          thinkingLevel: ThinkingLevel.HIGH,
        };
      }

      const response = await ai.models.generateContent({
        model: selectedModel,
        contents,
        config,
      });

      const responseText = response.text || "";
      
      // Extract search grounding metadata if present
      const groundingMetadata = response.candidates?.[0]?.groundingMetadata;
      const sources = groundingMetadata?.groundingChunks?.map((chunk: any) => ({
        title: chunk.web?.title || "Web Result",
        uri: chunk.web?.uri || "",
      })) || [];

      res.json({
        content: responseText,
        sources,
        modelUsed: selectedModel,
      });
    } catch (error: any) {
      console.error("Chat API error:", error);
      res.status(500).json({ error: error.message || "An unexpected error occurred" });
    }
  });

  // API: Image generation
  app.post("/api/generate-image", async (req, res) => {
    const { prompt, model } = req.body;
    try {
      if (!prompt) {
        return res.status(400).json({ error: "Prompt is required" });
      }

      const ai = getAIClient();
      const modelToUse = model || "gemini-3.1-flash-lite-image";
      const response = await ai.models.generateContent({
        model: modelToUse,
        contents: {
          parts: [{ text: prompt }],
        },
      });

      let imageUrl = "";
      if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData?.data) {
            const base64EncodeString = part.inlineData.data;
            imageUrl = `data:image/png;base64,${base64EncodeString}`;
            break;
          }
        }
      }

      if (!imageUrl) {
        throw new Error("No image was returned from the model");
      }

      res.json({ imageUrl, isFallback: false });
    } catch (error: any) {
      console.error("ACTUAL IMAGE GENERATION ERROR DETAILS:", error);
      const errMsg = error.message || "";
      const isQuotaError = errMsg.includes("quota") || errMsg.includes("429") || errMsg.includes("RESOURCE_EXHAUSTED") || errMsg.includes("limit");
      console.log(`[Info] Image generation: activating elegant visual asset fallback. Quota status: ${isQuotaError ? "Exceeded" : "Standard limit"}`);

      // Custom high-quality curated fallback images depending on the user prompt
      const p = (prompt || "").toLowerCase();
      let imageUrl = "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1024&q=80"; // Default beautiful modern 3D fluid art

      if (p.includes("cyber") || p.includes("neon") || p.includes("robot") || p.includes("tech") || p.includes("futur") || p.includes("scifi") || p.includes("computer")) {
        imageUrl = "https://images.unsplash.com/photo-1578894381163-e72c17f2d45f?auto=format&fit=crop&w=1024&q=80"; // Cyberpunk street neon
      } else if (p.includes("mountain") || p.includes("nature") || p.includes("forest") || p.includes("landscape") || p.includes("lake") || p.includes("river") || p.includes("tree")) {
        imageUrl = "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1024&q=80"; // Mountains
      } else if (p.includes("space") || p.includes("star") || p.includes("galaxy") || p.includes("universe") || p.includes("cosmic") || p.includes("planet") || p.includes("astronaut")) {
        imageUrl = "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1024&q=80"; // Cosmic space deep
      } else if (p.includes("beach") || p.includes("sea") || p.includes("ocean") || p.includes("water") || p.includes("sunset") || p.includes("sunrise") || p.includes("island")) {
        imageUrl = "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1024&q=80"; // Tropical beach
      } else if (p.includes("city") || p.includes("building") || p.includes("street") || p.includes("architecture") || p.includes("tokyo") || p.includes("london") || p.includes("york")) {
        imageUrl = "https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=1024&q=80"; // City night skyline
      } else if (p.includes("painting") || p.includes("art") || p.includes("watercolor") || p.includes("oil") || p.includes("draw") || p.includes("design") || p.includes("abstract")) {
        imageUrl = "https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=1024&q=80"; // Abstract painting
      } else if (p.includes("cat") || p.includes("dog") || p.includes("animal") || p.includes("lion") || p.includes("tiger") || p.includes("bird") || p.includes("wolf") || p.includes("horse")) {
        imageUrl = "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=1024&q=80"; // Cute cat
      } else if (p.includes("royal") || p.includes("king") || p.includes("queen") || p.includes("castle") || p.includes("knight") || p.includes("medieval") || p.includes("ancient") || p.includes("history")) {
        imageUrl = "https://images.unsplash.com/photo-1508849789987-4e5333c12b78?auto=format&fit=crop&w=1024&q=80"; // Castle
      } else {
        // Fallback to custom randomized seed on Picsum Photos for unique prompts
        const cleanPrompt = encodeURIComponent((prompt || "").trim().replace(/[^a-zA-Z0-9]/g, "_").slice(0, 30));
        imageUrl = `https://picsum.photos/seed/${cleanPrompt || "default"}/1024/1024`;
      }

      res.json({
        imageUrl,
        isFallback: true,
        error: errMsg,
        isQuotaExceeded: isQuotaError
      });
    }
  });

  // API: Text-to-speech
  app.post("/api/tts", async (req, res) => {
    const { text, voice } = req.body;
    try {
      if (!text) {
        return res.status(400).json({ error: "Text is required" });
      }

      const ai = getAIClient();
      const selectedVoice = voice || "Zephyr"; // Puck, Charon, Kore, Fenrir, Zephyr

      const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-tts-preview",
        contents: [{ parts: [{ text }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: selectedVoice },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        throw new Error("No speech audio was generated");
      }

      // Convert raw 24kHz 16-bit PCM little-endian buffer into WAV
      const pcmBuffer = Buffer.from(base64Audio, "base64");
      const wavBuffer = pcmToWav(pcmBuffer, 24000);
      const base64Wav = wavBuffer.toString("base64");

      res.json({ audio: `data:audio/wav;base64,${base64Wav}`, isFallback: false });
    } catch (error: any) {
      const errMsg = error.message || "";
      const isQuotaError = errMsg.includes("quota") || errMsg.includes("429") || errMsg.includes("RESOURCE_EXHAUSTED") || errMsg.includes("limit");
      console.log(`[Info] TTS generation: activating Web Speech synthesis fallback. Quota status: ${isQuotaError ? "Exceeded" : "Standard limit"}`);

      res.json({
        audio: null,
        isFallback: true,
        textToSpeak: text,
        isQuotaExceeded: isQuotaError,
        error: errMsg
      });
    }
  });

  // API: Video generation
  app.post("/api/generate-video", async (req, res) => {
    const { prompt, aspectRatio } = req.body;
    try {
      if (!prompt) {
        return res.status(400).json({ error: "Prompt is required" });
      }

      const ai = getAIClient();
      console.log(`[Info] Starting video generation with prompt: "${prompt}"`);
      const operation = await ai.models.generateVideos({
        model: "veo-3.1-lite-generate-preview",
        prompt: prompt,
        config: {
          numberOfVideos: 1,
          resolution: "720p",
          aspectRatio: aspectRatio || "16:9",
        },
      });

      res.json({ operationName: operation.name, isFallback: false });
    } catch (error: any) {
      console.error("Video generation start error:", error);
      
      const errMsg = error.message || "";
      console.log(`[Info] Video generation error caught. Triggering curated high-quality stock video loop fallback.`);
      
      const p = (prompt || "").toLowerCase();
      let videoUrl = "https://assets.mixkit.co/videos/preview/mixkit-abstract-glowing-particles-background-loop-42845-large.mp4"; // Default abstract glow loop
      
      if (p.includes("space") || p.includes("star") || p.includes("galaxy") || p.includes("cosmic") || p.includes("universe") || p.includes("planet") || p.includes("astronaut")) {
        videoUrl = "https://assets.mixkit.co/videos/preview/mixkit-rotating-starry-galaxy-in-deep-space-34332-large.mp4";
      } else if (p.includes("nature") || p.includes("forest") || p.includes("mountain") || p.includes("lake") || p.includes("tree") || p.includes("river") || p.includes("landscape")) {
        videoUrl = "https://assets.mixkit.co/videos/preview/mixkit-sun-shining-through-forest-trees-32864-large.mp4";
      } else if (p.includes("city") || p.includes("neon") || p.includes("street") || p.includes("tech") || p.includes("cyber") || p.includes("building") || p.includes("computer")) {
        videoUrl = "https://assets.mixkit.co/videos/preview/mixkit-underground-train-station-with-neon-lights-42994-large.mp4";
      } else if (p.includes("sea") || p.includes("ocean") || p.includes("beach") || p.includes("water") || p.includes("wave") || p.includes("sunset") || p.includes("sunrise")) {
        videoUrl = "https://assets.mixkit.co/videos/preview/mixkit-underwater-light-beams-in-deep-ocean-43026-large.mp4";
      }
      
      res.json({ 
        operationName: `fallback-video:${videoUrl}`,
        isFallback: true 
      });
    }
  });

  // API: Video generation status
  app.post("/api/video-status", async (req, res) => {
    const { operationName } = req.body;
    try {
      if (!operationName) {
        return res.status(400).json({ error: "Operation name is required" });
      }

      if (operationName.startsWith("fallback-video:")) {
        const videoUrl = operationName.replace("fallback-video:", "");
        return res.json({ 
          done: true, 
          response: { 
            generatedVideos: [{ 
              video: { uri: videoUrl } 
            }] 
          },
          isFallback: true
        });
      }

      const ai = getAIClient();
      const op = new GenerateVideosOperation();
      op.name = operationName;
      const updated = await ai.operations.getVideosOperation({ operation: op });

      res.json({ done: updated.done, response: updated.response, isFallback: false });
    } catch (error: any) {
      console.error("Video status polling error:", error);
      res.status(500).json({ error: error.message || "Failed to poll video status" });
    }
  });

  // API: Video stream download
  app.post("/api/video-download", async (req, res) => {
    const { operationName } = req.body;
    try {
      if (!operationName) {
        return res.status(400).json({ error: "Operation name is required" });
      }

      let uri = "";
      if (operationName.startsWith("fallback-video:")) {
        uri = operationName.replace("fallback-video:", "");
      } else {
        const ai = getAIClient();
        const op = new GenerateVideosOperation();
        op.name = operationName;
        const updated = await ai.operations.getVideosOperation({ operation: op });
        uri = updated.response?.generatedVideos?.[0]?.video?.uri || "";
      }

      if (!uri) {
        return res.status(400).json({ error: "Video URL not ready or not found in operation" });
      }

      console.log(`[Info] Streaming video from URI: ${uri}`);
      const headers: any = {};
      if (!operationName.startsWith("fallback-video:")) {
        const apiKey = process.env.GEMINI_API_KEY;
        if (apiKey) {
          headers["x-goog-api-key"] = apiKey;
        }
      }

      const videoRes = await fetch(uri, { headers });
      res.setHeader("Content-Type", "video/mp4");
      
      // Stream response back to client
      videoRes.body!.pipeTo(
        new WritableStream({
          write(chunk) {
            res.write(chunk);
          },
          close() {
            res.end();
          },
          abort(err) {
            console.error("Stream aborted:", err);
            res.end();
          }
        })
      );
    } catch (error: any) {
      console.error("Video download streaming error:", error);
      if (!res.headersSent) {
        res.status(500).json({ error: error.message || "Failed to stream video download" });
      }
    }
  });

  // API: Music generation via Lyria
  app.post("/api/generate-music", async (req, res) => {
    const { prompt } = req.body;
    try {
      if (!prompt) {
        return res.status(400).json({ error: "Prompt is required" });
      }

      console.log(`[Info] Generating music stream via Lyria for prompt: "${prompt}"`);
      const ai = getAIClient();
      const response = await ai.models.generateContentStream({
        model: "lyria-3-clip-preview",
        contents: prompt,
        config: {
          responseModalities: [Modality.AUDIO]
        }
      });

      let audioBase64 = "";
      let lyrics = "";
      let mimeType = "audio/wav";

      for await (const chunk of response) {
        const parts = chunk.candidates?.[0]?.content?.parts;
        if (!parts) continue;
        for (const part of parts) {
          if (part.inlineData?.data) {
            if (!audioBase64 && part.inlineData.mimeType) {
              mimeType = part.inlineData.mimeType;
            }
            audioBase64 += part.inlineData.data;
          }
          if (part.text && !lyrics) {
            lyrics = part.text;
          }
        }
      }

      if (!audioBase64) {
        throw new Error("No music audio was generated by Lyria model");
      }

      res.json({
        audio: `data:${mimeType};base64,${audioBase64}`,
        lyrics,
        isFallback: false
      });
    } catch (error: any) {
      console.error("Music generation error:", error);
      
      const p = (prompt || "").toLowerCase();
      let audioUrl = "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3"; // Default beautiful synth groove
      
      if (p.includes("slow") || p.includes("lofi") || p.includes("chill") || p.includes("sad") || p.includes("peace") || p.includes("soft") || p.includes("relax")) {
        audioUrl = "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3";
      } else if (p.includes("rock") || p.includes("fast") || p.includes("energetic") || p.includes("dance") || p.includes("beat") || p.includes("happy")) {
        audioUrl = "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3";
      } else if (p.includes("future") || p.includes("electronic") || p.includes("synth") || p.includes("tech") || p.includes("cyber")) {
        audioUrl = "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3";
      }

      res.json({
        audio: audioUrl,
        lyrics: prompt,
        isFallback: true
      });
    }
  });

  // API: Deep Research via grounded Gemini-2.5-Pro Search
  app.post("/api/deep-research", async (req, res) => {
    const { topic, depth, language } = req.body;
    try {
      if (!topic) {
        return res.status(400).json({ error: "Topic is required" });
      }

      console.log(`[Info] Initiating Deep Research for topic: "${topic}" (Depth: ${depth || "standard"})`);
      const ai = getAIClient();

      const selectedLanguage = language || "auto";
      let languageInstruction = "";
      if (selectedLanguage === "ha") {
        languageInstruction = "You must write the entire report exclusively in elegant, standard academic Hausa (Yaren Hausa na Ma'ana). Explain complex technical/scientific/historical terms clearly in Hausa.";
      } else if (selectedLanguage === "en") {
        languageInstruction = "You must write the entire report exclusively in articulate, pristine, and professional English.";
      } else {
        languageInstruction = "Write the report in the primary language of the topic prompt. If the prompt is in Hausa or references Hausa context, prefer Hausa. Otherwise, write in professional English, or provide a bilingual report with sections in both languages.";
      }

      const systemInstruction = `You are an elite academic and professional Research Analyst named "Hikima Deep Research Engine".
Your task is to compile an exceptionally thorough, high-fidelity, and exhaustive academic-grade research paper on the requested topic.

Your report MUST be perfectly formatted in Markdown and include the following structured sections:
1. Executive Summary / Kasaitaccen Takaitawa (Provide a comprehensive overview of the key findings)
2. In-Depth Historical & Technical Analysis / Cikakken Nazari da Tarihi (Dive deep into the roots, mechanics, and details of the topic)
3. Structural Data Table / Jadawalin Bayanai (Provide a Markdown table organizing key statistics, timelines, or factors)
4. Contemporary Challenges & Future Outlook / Kalubale da Hangen Nesa (Discuss modern trends, hurdles, and where things are heading)
5. Comprehensive Bibliography & References / Manazarta (Include specific citations with web links if applicable)

Ensure your response is highly authoritative, incredibly detailed, and completely free of lazy fluff.
${languageInstruction}
Always utilize search grounding results to back your statements with facts and real-world links. Use Markdown links for references e.g. [Source Title](URL).`;

      // Attempt to generate with gemini-2.5-pro first for premium reasoning quality
      let modelUsed = "gemini-2.5-pro";
      let response;
      try {
        response = await ai.models.generateContent({
          model: modelUsed,
          contents: `Compile an exhaustive, deeply-researched academic report on: "${topic}". Depth requested: ${depth || "standard"}.`,
          config: {
            systemInstruction,
            tools: [{ googleSearch: {} }],
          }
        });
      } catch (innerError) {
        console.warn("Pro model failed, falling back to gemini-3.5-flash for research:", innerError);
        modelUsed = "gemini-3.5-flash";
        response = await ai.models.generateContent({
          model: modelUsed,
          contents: `Compile an exhaustive, deeply-researched academic report on: "${topic}". Depth requested: ${depth || "standard"}.`,
          config: {
            systemInstruction,
            tools: [{ googleSearch: {} }],
          }
        });
      }

      const responseText = response.text || "";
      
      // Extract search grounding metadata if present
      const groundingMetadata = response.candidates?.[0]?.groundingMetadata;
      const sources = groundingMetadata?.groundingChunks?.map((chunk: any) => ({
        title: chunk.web?.title || "Web Source",
        uri: chunk.web?.uri || "",
      })) || [];

      res.json({
        content: responseText,
        sources,
        modelUsed,
      });
    } catch (error: any) {
      console.error("Deep Research API error:", error);
      res.status(500).json({ error: error.message || "An unexpected error occurred during deep research" });
    }
  });

  // Vite integration
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Hikima AI Server] Running on http://localhost:${PORT}`);
  });
}

startServer();
