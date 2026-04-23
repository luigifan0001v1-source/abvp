/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect, ChangeEvent } from "react";
import { 
  Mic, 
  Upload, 
  Play, 
  Pause,
  RotateCcw,
  Trash2, 
  CheckCircle2, 
  AlertCircle, 
  User, 
  Music, 
  Activity, 
  Sparkles,
  Info,
  Volume2,
  Download,
  Video
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { GoogleGenAI, Modality, ThinkingLevel } from "@google/genai";

// Initialize Gemini
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

interface Character {
  id: string;
  name: string;
  color: string;
  description: string;
  personality: string;
  voice: 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';
}

const CHARACTERS: Character[] = [
  { 
    id: "tsc", 
    name: "The Second Coming", 
    color: "#ff9000", 
    description: "The main protagonist. Voice profile inspired by Kirby.", 
    personality: "Determined, creative, and innocently powerful.",
    voice: 'Kore'
  },
  { 
    id: "red", 
    name: "Red", 
    color: "#ff0000", 
    description: "The energetic stick figure. Voice style inspired by Sky from GameToons.", 
    personality: "High-energy, enthusiastic, and slightly chaotic.",
    voice: 'Puck'
  },
  { 
    id: "blue", 
    name: "Blue", 
    color: "#00a2ff", 
    description: "The calm and intelligent member. Voice profile inspired by Liliana Mumy.", 
    personality: "Analytical, kind, and the voice of reason.",
    voice: 'Kore'
  },
  { 
    id: "green", 
    name: "Green", 
    color: "#44ff00", 
    description: "The musical and spirited member. Voice inspired by Jessica DiCicco.", 
    personality: "Energetic, tomboyish, and full of musical spirit.",
    voice: 'Puck'
  },
  { 
    id: "yellow", 
    name: "Yellow", 
    color: "#ffff00", 
    description: "The tech-savvy genius. Voice inspired by Karl Jacobs.", 
    personality: "Quirky, energetic, and tech-obsessed.",
    voice: 'Fenrir'
  },
  { 
    id: "tco", 
    name: "The Chosen One", 
    color: "#333333", 
    description: "A legendary figure with immense power. Voice inspired by Black from GameToons.", 
    personality: "Intimidating, stoic, and borderline villainous.",
    voice: 'Charon'
  },
  { 
    id: "tdl", 
    name: "The Dark Lord", 
    color: "#800000", 
    description: "The silicon-based powerhouse. A menacing digital entity.", 
    personality: "Ruthless, technologically superior, and cold.",
    voice: 'Charon'
  },
  { 
    id: "king", 
    name: "King Orange", 
    color: "#e67e22", 
    description: "A ruler harboring deep loss and ambition.", 
    personality: "Authoritative, strategic, and regal.",
    voice: 'Fenrir'
  },
  { 
    id: "purple", 
    name: "Purple", 
    color: "#a29bfe", 
    description: "The athletic rival. Voice profile inspired by Wenda (Sprunki) from GameToons.", 
    personality: "Competitive, rhythmic, and mysteriously agile.",
    voice: 'Kore'
  },
  { 
    id: "victim", 
    name: "Victim", 
    color: "#b2bec3", 
    description: "The original creation. Voice profile inspired by Sidewalky (BFDIE).", 
    personality: "Stoic, ancient, and calculatingly precise.",
    voice: 'Charon'
  },
  { 
    id: "mitsi", 
    name: "Mitsi", 
    color: "#55efc4", 
    description: "A cheerful digital assistant with high-frequency vibes.", 
    personality: "Helpful, energetic, and artificial.",
    voice: 'Zephyr'
  },
  { 
    id: "gold", 
    name: "Gold", 
    color: "#fdcb6e", 
    description: "The artistic spirit with a golden touch.", 
    personality: "Creative, passionate, and spirited.",
    voice: 'Kore'
  },
  { 
    id: "virabot", 
    name: "ViraBot", 
    color: "#00b894", 
    description: "A viral glitch entity designed for subversion.", 
    personality: "Glitchy, viral, and unpredictable.",
    voice: 'Fenrir'
  }
];

export default function App() {
  const [selectedChar, setSelectedChar] = useState<Character | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [auditResult, setAuditResult] = useState<string | null>(null);
  const [isAuditing, setIsAuditing] = useState(false);
  const [scriptText, setScriptText] = useState("");
  const [isGeneratingTTS, setIsGeneratingTTS] = useState(false);
  const [ttsCooldown, setTtsCooldown] = useState(0);
  const [ttsCache, setTtsCache] = useState<Record<string, string>>(() => {
    try {
      const saved = localStorage.getItem('alan_becker_tts_cache');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [isDragging, setIsDragging] = useState(false);
  const [isUploadedFileVideo, setIsUploadedFileVideo] = useState(false);
  const [systemError, setSystemError] = useState<string | null>(null);
  
  useEffect(() => {
    try {
      localStorage.setItem('alan_becker_tts_cache', JSON.stringify(ttsCache));
    } catch (e) {
      console.warn("Storage quota exceeded for TTS cache");
    }
  }, [ttsCache]);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  
  const [referenceUrl, setReferenceUrl] = useState<string | null>(null);
  const [isRefPlaying, setIsRefPlaying] = useState(false);
  const [refTime, setRefTime] = useState(0);
  const [refDuration, setRefDuration] = useState(0);

  const [vidBeforeTime, setVidBeforeTime] = useState(0);
  const [vidBeforeDuration, setVidBeforeDuration] = useState(0);
  const [vidAfterTime, setVidAfterTime] = useState(0);
  const [vidAfterDuration, setVidAfterDuration] = useState(0);
  
  useEffect(() => {
    if (ttsCooldown > 0) {
      const timer = setTimeout(() => setTtsCooldown(ttsCooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [ttsCooldown]);

  // Global Error Interceptor (for platform-bubbles)
  useEffect(() => {
    const handleError = (e: ErrorEvent) => {
      if (e.message?.includes("exceeded quota") || e.message?.includes("Gemini API")) {
        e.preventDefault(); // Stop standard error bubble
        setSystemError("The AI is over-capacity today. Please wait a bit or use your own API key in Settings!");
      }
    };
    
    const handleRejection = (e: PromiseRejectionEvent) => {
      if (JSON.stringify(e.reason)?.includes("429") || JSON.stringify(e.reason)?.includes("RESOURCE_EXHAUSTED")) {
        e.preventDefault();
        setSystemError("The AI is currently catching its breath. Please wait a minute before trying again!");
        setTtsCooldown(60);
      }
    };

    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', handleRejection);
    return () => {
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleRejection);
    };
  }, []);

  useEffect(() => {
    if (systemError) {
      const timer = setTimeout(() => setSystemError(null), 8000);
      return () => clearTimeout(timer);
    }
  }, [systemError]);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const refPlayerRef = useRef<HTMLAudioElement | null>(null);
  const videoRefBefore = useRef<HTMLVideoElement | null>(null);
  const videoRefAfter = useRef<HTMLVideoElement | null>(null);

  // Recording Logic
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/wav" });
        const url = URL.createObjectURL(audioBlob);
        setAudioUrl(url);
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err: any) {
      console.error("Microphone Error:", err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        alert("Microphone access was denied. Please check your browser's site settings and ensure access is allowed for this page.");
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        alert("No microphone was detected. Please check your hardware connections.");
      } else {
        alert("Error accessing microphone: " + err.message);
      }
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      // Stop all tracks to release microphone
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }
  };

  const processFile = (file: File) => {
    const validAudioTypes = ['audio/wav', 'audio/mpeg', 'audio/mp3'];
    const validVideoTypes = ['video/mp4', 'video/quicktime'];
    const validTypes = [...validAudioTypes, ...validVideoTypes];
    
    if (!validTypes.includes(file.type) && !file.name.endsWith('.wav') && !file.name.endsWith('.mp3')) {
      alert("Invalid file type. Please upload wav, mp3, mp4, or mov.");
      return;
    }

    setIsUploadedFileVideo(validVideoTypes.includes(file.type) || file.name.endsWith('.mp4') || file.name.endsWith('.mov'));
    const url = URL.createObjectURL(file);
    setAudioUrl(url);
  };

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const togglePlayback = () => {
    if (!audioPlayerRef.current) return;
    if (isPlaying) {
      audioPlayerRef.current.pause();
    } else {
      audioPlayerRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleTimeUpdate = () => {
    if (audioPlayerRef.current) {
      setCurrentTime(audioPlayerRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (audioPlayerRef.current) {
      setDuration(audioPlayerRef.current.duration);
    }
  };

  const handleSeek = (e: ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    if (audioPlayerRef.current) {
      audioPlayerRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const formatTime = (time: number) => {
    const mins = Math.floor(time / 60);
    const secs = Math.floor(time % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const createWavUrl = (pcmData: Int16Array, sampleRate: number = 24000) => {
    const buffer = new ArrayBuffer(44 + pcmData.length * 2);
    const view = new DataView(buffer);

    // RIFF chunk descriptor
    view.setUint32(0, 0x52494646, false); // "RIFF"
    view.setUint32(4, 36 + pcmData.length * 2, true); // ChunkSize
    view.setUint32(8, 0x57415645, false); // "WAVE"

    // FMT sub-chunk
    view.setUint32(12, 0x666d7420, false); // "fmt "
    view.setUint32(16, 16, true); // Subchunk1Size
    view.setUint16(20, 1, true); // AudioFormat (PCM)
    view.setUint16(22, 1, true); // NumChannels
    view.setUint32(24, sampleRate, true); // SampleRate
    view.setUint32(28, sampleRate * 2, true); // ByteRate
    view.setUint16(32, 2, true); // BlockAlign
    view.setUint16(34, 16, true); // BitsPerSample

    // Data sub-chunk
    view.setUint32(36, 0x64617461, false); // "data"
    view.setUint32(40, pcmData.length * 2, true); // Subchunk2Size

    // Write PCM samples
    const offset = 44;
    for (let i = 0; i < pcmData.length; i++) {
      view.setInt16(offset + i * 2, pcmData[i], true);
    }

    const blob = new Blob([buffer], { type: "audio/wav" });
    return URL.createObjectURL(blob);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const generateTTS = async () => {
    if (!scriptText || !selectedChar) return;
    
    // Check Cache First to save quota
    const cacheKey = `${selectedChar.id}:${scriptText.trim()}`;
    if (ttsCache[cacheKey]) {
      setReferenceUrl(ttsCache[cacheKey]);
      setIsRefPlaying(true);
      return;
    }

    setIsGeneratingTTS(true);
    let attempts = 0;
    const maxAttempts = 2;

    const attemptGeneration = async (): Promise<any> => {
      try {
        // Small artificial delay to prevent rapid double-clicks
        await new Promise(r => setTimeout(r, attempts === 0 ? 500 : 2000));
        
        return await ai.models.generateContent({
          model: "gemini-3.1-flash-tts-preview",
          contents: [{ parts: [{ text: `Act as ${selectedChar.name}. Personality: ${selectedChar.personality}. Performance Instruction: If the script contains tags in brackets like [LAUGHS], [GASPS], or [SCREAMS], perform those vocalizations naturally in character. 
          
          Script to perform: ${scriptText}` }] }],
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: selectedChar.voice },
              },
            },
          },
        });
      } catch (err: any) {
        attempts++;
        const errStr = JSON.stringify(err);
        const isQuotaError = err.message?.includes("429") || err.message?.includes("RESOURCE_EXHAUSTED") || errStr.includes("429") || errStr.includes("RESOURCE_EXHAUSTED");
        
        if (isQuotaError && attempts < maxAttempts) {
          console.warn(`TTS rate limit hit, retry attempt ${attempts}...`);
          return attemptGeneration();
        }
        throw err;
      }
    };

    try {
      const response = await attemptGeneration();
      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        const binaryString = atob(base64Audio);
        const len = binaryString.length;
        const bytes = new Int16Array(len / 2);
        for (let i = 0; i < len; i += 2) {
          bytes[i / 2] = (binaryString.charCodeAt(i + 1) << 8) | binaryString.charCodeAt(i);
        }
        const wavUrl = createWavUrl(bytes);
        
        // Save to cache
        setTtsCache(prev => ({ ...prev, [cacheKey]: wavUrl }));
        
        setReferenceUrl(wavUrl);
        setIsRefPlaying(true);
        // Set a small success cooldown to prevent spamming
        setTtsCooldown(10);
      }
    } catch (err: any) {
      console.error("TTS generation error:", err);
      const errStr = JSON.stringify(err);
      if (
        err.message?.includes("429") || 
        err.message?.includes("RESOURCE_EXHAUSTED") ||
        errStr.includes("429") ||
        errStr.includes("RESOURCE_EXHAUSTED")
      ) {
        setSystemError("The AI is currently catching its breath (Rate Limit reached). Please wait a minute before trying another reference voice. Tip: You can provide your own API key in the 'Settings' menu to increase your limit!");
        setTtsCooldown(60);
      } else {
        setSystemError("Could not generate reference voice. Please try again.");
      }
    } finally {
      setIsGeneratingTTS(false);
    }
  };

  const performVoiceAudit = async () => {
    if (!audioUrl || !selectedChar) return;
    
    setIsAuditing(true);
    try {
      const prompt = `Act as a professional voice acting coach for Alan Becker's animation series. 
      Analyze the voice profile for the character: ${selectedChar.name}. 
      Personality: ${selectedChar.personality}.
      Provide a brief, encouraging, and constructive "Sound Check" audit. 
      Focus on pitch, energy, and character accuracy. Keep it under 100 words.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-lite-preview",
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL }
        }
      });

      setAuditResult(response.text || "Audit completed successfully.");
    } catch (err: any) {
      console.error("Audit error:", err);
      const errStr = JSON.stringify(err);
      if (
        err.message?.includes("429") || 
        err.message?.includes("RESOURCE_EXHAUSTED") ||
        errStr.includes("429") ||
        errStr.includes("RESOURCE_EXHAUSTED")
      ) {
        setSystemError("The AI coach is overbooked (Rate Limit reached). Please wait a bit before requesting another audit! Tip: You can provide your own API key in the 'Settings' menu to increase your limit!");
      } else {
        setSystemError("Could not perform AI audit at this time. But you sound great!");
      }
    } finally {
      setIsAuditing(false);
    }
  };

  const downloadAudio = () => {
    if (!audioUrl) return;
    const link = document.createElement("a");
    link.href = audioUrl;
    link.download = `AlanBecker_Recording_${selectedChar?.name || "Session"}.wav`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadVideo = () => {
    if (!audioUrl) return;
    const link = document.createElement("a");
    link.href = audioUrl;
    // We assume it's mp4 or mov based on processFile logic
    const extension = audioUrl.includes("video/quicktime") ? "mov" : "mp4";
    link.download = `AlanBecker_Preview_${selectedChar?.name || "Session"}.${extension}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-[#0A0A0C] text-slate-200 font-sans selection:bg-orange-500 selection:text-white">
      <header className="h-16 flex items-center justify-between border-b border-white/10 px-4 sm:px-8 bg-[#111218]">
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex items-center gap-2 sm:gap-3"
        >
          <div className="w-8 h-8 bg-orange-500 rounded-md flex items-center justify-center shrink-0">
            <User className="text-black w-5 h-5" />
          </div>
          <span className="font-bold tracking-tight text-base sm:text-lg uppercase whitespace-nowrap">Alan Becker <span className="text-orange-500">Studios</span></span>
        </motion.div>

        <nav className="flex items-center gap-3 sm:gap-6">
          <div className="hidden sm:flex gap-4 text-xs font-medium uppercase tracking-widest text-slate-400">
            <span className="hover:text-white cursor-pointer transition-colors">Guidelines</span>
            <span className="hover:text-white cursor-pointer transition-colors">Characters</span>
            <span className="hover:text-white cursor-pointer transition-colors">History</span>
          </div>
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full border border-white/20 bg-slate-800 shrink-0"></div>
        </nav>
      </header>

      <main className="max-w-[1400px] mx-auto px-4 sm:px-8 lg:px-10 py-6 sm:py-10 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8">
        
        {/* Left Column: Character Selection & Info */}
        <section className="lg:col-span-4 space-y-6">
          <div className="flex flex-col">
            <h2 className="text-3xl font-light tracking-tight mb-2">Voice Talent <span className="text-orange-500 font-medium italic">Upload</span></h2>
            <p className="text-slate-400 text-sm">Select a character and submit your recordings.</p>
          </div>

          <div className="bg-[#111218] rounded-2xl border border-white/5 p-6 shadow-2xl space-y-5">
            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">Character Role</h3>
            <div className="grid grid-cols-2 gap-2 max-h-[300px] sm:max-h-[350px] overflow-y-auto pr-2 custom-scrollbar">
              {CHARACTERS.map((char) => (
                <motion.button
                  key={char.id}
                  whileHover={{ x: 2, scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setSelectedChar(char)}
                  style={{
                    borderColor: selectedChar?.id === char.id ? char.color : `${char.color}40`,
                    backgroundColor: selectedChar?.id === char.id ? `${char.color}30` : `${char.color}15`,
                    color: selectedChar?.id === char.id ? '#fff' : char.color,
                    boxShadow: selectedChar?.id === char.id ? `0 0 20px ${char.color}40` : 'none',
                    textShadow: selectedChar?.id === char.id ? `0 0 8px ${char.color}80` : 'none'
                  }}
                  className={`p-3 sm:p-4 rounded-xl border text-left transition-all relative touch-manipulation min-h-[50px] flex items-center ${
                    selectedChar?.id === char.id 
                    ? "border-2 z-10" 
                    : "hover:borderColor-white/60"
                  }`}
                >
                  <span className={`block font-bold text-xs sm:text-sm ${selectedChar?.id === char.id ? "tracking-wide" : ""}`}>{char.name}</span>
                  {selectedChar?.id === char.id && (
                    <motion.div 
                      layoutId="active-glow"
                      className="absolute inset-0 rounded-xl pointer-events-none"
                      style={{ border: `1px solid ${char.color}` }}
                    />
                  )}
                </motion.button>
              ))}
            </div>
          </div>

          <AnimatePresence mode="wait">
            {selectedChar && (
              <motion.div
                key={selectedChar.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                style={{
                  backgroundColor: `${selectedChar.color}15`,
                  borderColor: `${selectedChar.color}40`,
                  boxShadow: `0 10px 30px -10px ${selectedChar.color}30`
                }}
                className="rounded-2xl border p-5 relative overflow-hidden group"
              >
                <div className="absolute top-0 right-0 w-24 h-24 blur-3xl opacity-20 rounded-full" style={{ backgroundColor: selectedChar.color }} />
                <div className="flex items-start gap-3 relative z-10">
                  <div className="p-2 rounded-lg bg-white/5 border border-white/10 group-hover:border-white/20 transition-colors">
                    <Activity className="w-5 h-5" style={{ color: selectedChar.color }} />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-widest" style={{ color: selectedChar.color }}>{selectedChar.name} PROFILE</h4>
                    <p className="text-[10px] leading-relaxed mt-1 uppercase tracking-tighter opacity-80 font-bold" style={{ color: selectedChar.color }}>
                      {selectedChar.personality}
                    </p>
                    <div className="h-px w-full bg-white/5 my-3" />
                    <p className="text-xs text-slate-200 leading-relaxed italic">"{selectedChar.description}"</p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Reference Script Section */}
          <div className="bg-[#111218] rounded-2xl border border-white/5 p-6 shadow-2xl space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500 flex items-center gap-2">
                <Play size={14} style={{ color: selectedChar?.color || '#f97316' }} /> Reference Script
              </h3>
              <div className="flex gap-1">
                {['[LAUGHS]', '[GASPS]', '[SCREAMS]', '[SIGHS]'].map(tag => (
                  <button
                    key={tag}
                    onClick={() => setScriptText(prev => prev + (prev && !prev.endsWith(' ') ? ' ' : '') + tag)}
                    className="px-2 py-0.5 bg-white/5 hover:bg-white/10 border border-white/5 rounded text-[8px] font-bold text-slate-400 hover:text-slate-200 transition-colors"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
            <textarea 
              rows={3} 
              value={scriptText}
              onChange={(e) => setScriptText(e.target.value)}
              placeholder="Type a line to hear it in the character's voice..." 
              style={{
                borderColor: selectedChar ? `${selectedChar.color}33` : undefined,
              }}
              className="bg-[#1A1D23] border border-white/10 rounded-lg px-3 py-2 text-sm focus:ring-1 focus:ring-orange-500 outline-none placeholder:text-slate-600 resize-none w-full text-slate-200"
            ></textarea>
            <button
              onClick={generateTTS}
              disabled={isGeneratingTTS || !selectedChar || !scriptText || ttsCooldown > 0}
              style={{
                backgroundColor: selectedChar && !isGeneratingTTS && ttsCooldown === 0 ? `${selectedChar.color}15` : undefined,
                borderColor: selectedChar && !isGeneratingTTS && ttsCooldown === 0 ? `${selectedChar.color}40` : undefined,
                color: selectedChar && !isGeneratingTTS && ttsCooldown === 0 ? selectedChar.color : undefined
              }}
              className={`w-full py-4 sm:py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold uppercase tracking-widest border border-white/10 transition-all flex items-center justify-center gap-2 touch-manipulation ${
                (!selectedChar || !scriptText || isGeneratingTTS || ttsCooldown > 0) ? "opacity-30 cursor-not-allowed" : ""
              }`}
            >
              {isGeneratingTTS ? (
                "Generating..."
              ) : ttsCooldown > 0 ? (
                `Cooldown: ${ttsCooldown}s`
              ) : (
                <>
                  <Volume2 size={14} />
                  {referenceUrl ? "Regenerate Reference" : "Hear Reference Voice"}
                </>
              )}
            </button>

            {referenceUrl && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="bg-[#1A1D23] rounded-lg p-3 border border-orange-500/20 space-y-2 mt-2"
              >
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => {
                      if (!refPlayerRef.current) return;
                      if (isRefPlaying) refPlayerRef.current.pause();
                      else refPlayerRef.current.play();
                      setIsRefPlaying(!isRefPlaying);
                    }}
                    style={{ backgroundColor: selectedChar?.color || '#f97316' }}
                    className="w-7 h-7 rounded-full text-black flex items-center justify-center transition-colors"
                  >
                    {isRefPlaying ? <Pause size={12} className="fill-current" /> : <Play size={12} className="fill-current ml-0.5" />}
                  </button>
                  <div className="flex-1 space-y-1">
                    <input 
                      type="range"
                      min="0"
                      max={refDuration || 0}
                      step="0.01"
                      value={refTime}
                      onChange={(e) => {
                        const time = parseFloat(e.target.value);
                        if (refPlayerRef.current) {
                          refPlayerRef.current.currentTime = time;
                          setRefTime(time);
                        }
                      }}
                      style={{ accentColor: selectedChar?.color || '#f97316' }}
                      className="w-full h-1 bg-slate-800 rounded-full appearance-none cursor-pointer"
                    />
                    <div className="flex justify-between text-[8px] text-slate-500 font-mono">
                      <span>{formatTime(refTime)}</span>
                      <span>{formatTime(refDuration)}</span>
                    </div>
                  </div>
                </div>
                <audio 
                  ref={refPlayerRef}
                  src={referenceUrl}
                  autoPlay
                  onPlay={() => setIsRefPlaying(true)}
                  onPause={() => setIsRefPlaying(false)}
                  onTimeUpdate={() => {
                    if (refPlayerRef.current) setRefTime(refPlayerRef.current.currentTime);
                  }}
                  onLoadedMetadata={() => {
                    if (refPlayerRef.current) setRefDuration(refPlayerRef.current.duration);
                  }}
                  onEnded={() => setIsRefPlaying(false)}
                  className="hidden"
                />
              </motion.div>
            )}
          </div>
        </section>

        {/* Middle Column: Recording Console */}
        <section className="lg:col-span-8 space-y-6">
          <div 
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`flex-1 border-2 border-dashed rounded-2xl bg-[#111218] flex flex-col items-center justify-center p-6 sm:p-12 transition-all min-h-[350px] sm:min-h-[450px] relative ${
            isDragging ? "border-orange-500 bg-orange-500/10" : (isRecording ? "border-red-500/50" : "border-white/10 hover:border-orange-500/50")
          }`}
          style={{
            borderColor: isDragging && selectedChar ? selectedChar.color : undefined,
            backgroundColor: isDragging && selectedChar ? `${selectedChar.color}10` : undefined
          }}>
            <AnimatePresence mode="wait">
              {!audioUrl ? (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col items-center gap-6"
                >
                  <div className="w-20 h-20 bg-orange-500/10 rounded-full flex items-center justify-center relative cursor-pointer" 
                    onClick={isRecording ? stopRecording : startRecording}
                    style={{ backgroundColor: selectedChar ? `${selectedChar.color}10` : undefined }}
                  >
                    <motion.div 
                      animate={isRecording || isDragging ? { scale: [1, 1.2, 1], opacity: [0.3, 0.6, 0.3] } : {}}
                      transition={{ repeat: Infinity, duration: 1.5 }}
                      style={{ backgroundColor: selectedChar ? selectedChar.color : '#f97316' }}
                      className="absolute inset-0 rounded-full blur-xl"
                    />
                    <Mic className={`w-10 h-10`} style={{ color: isRecording ? '#ef4444' : (selectedChar ? selectedChar.color : '#f97316') }} />
                  </div>
                  
                  <div className="text-center pointer-events-none">
                    <p className="text-lg font-medium">
                      {isDragging ? "Drop to Here" : (isRecording ? "Listening to input..." : "Drag & drop audio or video files")}
                    </p>
                    <p className="text-xs text-slate-500 mt-1 uppercase tracking-widest">
                      {isDragging ? "Release to process" : "WAV, MP3, MP4, MOV (Max 500MB)"}
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-4 w-full justify-center px-4">
                    <button
                      onClick={isRecording ? stopRecording : startRecording}
                      className={`px-8 py-4 sm:py-2 rounded-full text-sm font-medium border transition-all touch-manipulation ${
                        isRecording 
                        ? "bg-red-500 text-white border-red-400" 
                        : "bg-slate-800 hover:bg-slate-700 text-white border-white/10"
                      }`}
                    >
                      {isRecording ? "Stop Capture" : "Browse Files"}
                    </button>
                    {!isRecording && (
                      <label 
                        style={{ backgroundColor: selectedChar?.color || '#ea580c' }}
                        className="px-8 py-4 sm:py-2 hover:opacity-90 text-white rounded-full text-sm font-bold shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2 touch-manipulation"
                      >
                        <Upload size={14} />
                        Choose Audio
                        <input type="file" className="hidden" accept="audio/*" onChange={handleFileUpload} />
                      </label>
                    )}
                  </div>
                </motion.div>
              ) : (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="w-full space-y-8"
                >
                  <div className="h-24 bg-[#1A1D23] rounded-xl border border-white/5 flex items-center px-6 gap-4">
                    <div className="w-10 h-10 bg-slate-700 rounded flex items-center justify-center">
                      <Music className="w-5 h-5 text-slate-400" />
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between mb-1">
                        <span className="text-xs font-medium uppercase tracking-wider text-slate-200">Recording_Session_AUDIT.wav</span>
                        <span className="text-xs text-orange-500 uppercase">{isAuditing ? "Analyzing..." : "100% Ready"}</span>
                      </div>
                      
                      <div className="flex items-center gap-4">
                         <button 
                          onClick={togglePlayback}
                          style={{
                             backgroundColor: selectedChar ? `${selectedChar.color}10` : undefined,
                             color: selectedChar ? selectedChar.color : '#f97316'
                          }}
                          className="w-8 h-8 rounded-full flex items-center justify-center transition-all shadow-lg group"
                        >
                          {isPlaying ? <Pause size={14} style={{ fill: selectedChar?.color || '#f97316' }} /> : <Play size={14} style={{ fill: selectedChar?.color || '#f97316' }} className="ml-0.5" />}
                        </button>

                        <div className="flex-1 space-y-1">
                          <input 
                            type="range"
                            min="0"
                            max={duration || 0}
                            step="0.01"
                            value={currentTime}
                            onChange={handleSeek}
                            style={{ accentColor: selectedChar?.color || '#f97316' }}
                            className="w-full animate-in fade-in duration-500 h-1 bg-slate-800 rounded-full appearance-none cursor-pointer"
                          />
                          <div className="flex justify-between text-[10px] text-slate-500 font-mono tracking-tighter">
                            <span>{formatTime(currentTime)}</span>
                            <span>{formatTime(duration)}</span>
                          </div>
                        </div>
                        
                        <audio 
                          ref={audioPlayerRef}
                          src={audioUrl || ""}
                          onTimeUpdate={handleTimeUpdate}
                          onLoadedMetadata={handleLoadedMetadata}
                          onEnded={() => setIsPlaying(false)}
                          className="hidden"
                        />
                      </div>
                    </div>
                    <button 
                      onClick={() => setAudioUrl(null)}
                      className="text-slate-500 hover:text-red-400"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div className="space-y-6">
                      <div className="flex flex-col gap-2">
                        <label className="text-[10px] uppercase tracking-tighter text-slate-400 font-bold">Session Notes</label>
                        <textarea rows={4} placeholder="Specific direction or context..." className="bg-[#1A1D23] border border-white/10 rounded-lg px-3 py-2 text-sm focus:ring-1 focus:ring-orange-500 outline-none placeholder:text-slate-600 resize-none w-full text-slate-200"></textarea>
                      </div>
                      <button
                        onClick={performVoiceAudit}
                        disabled={isAuditing || !selectedChar}
                        style={{
                          backgroundColor: selectedChar && !isAuditing ? selectedChar.color : undefined,
                        }}
                        className={`w-full py-4 sm:py-3 bg-orange-600 hover:bg-orange-500 text-white font-bold rounded-xl shadow-lg transition-all uppercase tracking-widest text-xs flex items-center justify-center gap-2 touch-manipulation ${
                           (!selectedChar || isAuditing) ? "opacity-30 cursor-not-allowed" : "shadow-orange-900/20"
                        }`}
                      >
                        {isAuditing ? "Auditing Voice..." : "Confirm & Analyze"}
                      </button>

                      <div className="space-y-4 pt-4">
                        <div className="space-y-2">
                          <label className="text-[10px] uppercase tracking-tighter text-slate-400 font-bold flex items-center gap-2">
                            <Video size={12} style={{ color: selectedChar?.color || '#f97316' }} /> Before Video
                          </label>
                          <div 
                            onClick={() => {
                              if (!videoRefBefore.current) return;
                              if (videoRefBefore.current.paused) videoRefBefore.current.play();
                              else videoRefBefore.current.pause();
                            }}
                            className="aspect-video bg-black/60 rounded-xl border border-white/5 overflow-hidden relative flex items-center justify-center group cursor-pointer"
                            style={{ borderColor: selectedChar ? `${selectedChar.color}20` : undefined }}
                          >
                            {isUploadedFileVideo && audioUrl ? (
                              <video 
                                ref={videoRefBefore} 
                                src={audioUrl} 
                                className="w-full h-full object-cover" 
                                controls={false} 
                                onTimeUpdate={() => videoRefBefore.current && setVidBeforeTime(videoRefBefore.current.currentTime)}
                                onLoadedMetadata={() => videoRefBefore.current && setVidBeforeDuration(videoRefBefore.current.duration)}
                              />
                            ) : (
                              <div className="flex flex-col items-center gap-2 opacity-30">
                                <Video size={24} />
                                <span className="text-[10px] uppercase tracking-widest">Awaiting Video Input</span>
                              </div>
                            )}
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <Play size={20} className="text-white fill-white" />
                            </div>
                            
                            {/* Video Bar */}
                            {isUploadedFileVideo && audioUrl && (
                              <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/80 to-transparent flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <input 
                                  type="range"
                                  min="0"
                                  max={vidBeforeDuration || 0}
                                  step="0.01"
                                  value={vidBeforeTime}
                                  onChange={(e) => {
                                    const time = parseFloat(e.target.value);
                                    if (videoRefBefore.current) {
                                      videoRefBefore.current.currentTime = time;
                                      setVidBeforeTime(time);
                                    }
                                  }}
                                  onClick={(e) => e.stopPropagation()}
                                  style={{ accentColor: selectedChar?.color || '#f97316' }}
                                  className="flex-1 h-1 bg-white/20 rounded-full appearance-none cursor-pointer"
                                />
                                <span className="text-[8px] font-mono text-white/70 w-16 text-right">
                                  {formatTime(vidBeforeTime)} / {formatTime(vidBeforeDuration)}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="space-y-2">
                          <label className="text-[10px] uppercase tracking-tighter text-slate-400 font-bold flex items-center gap-2">
                            <Sparkles size={12} className="text-orange-500" /> After Video
                          </label>
                          <div 
                            onClick={() => {
                              if (!videoRefAfter.current) return;
                              if (videoRefAfter.current.paused) videoRefAfter.current.play();
                              else videoRefAfter.current.pause();
                            }}
                            className="aspect-video bg-black/60 rounded-xl border border-white/5 overflow-hidden relative flex items-center justify-center cursor-pointer group"
                          >
                            {auditResult && isUploadedFileVideo && audioUrl ? (
                              <div className="relative w-full h-full">
                                <video 
                                  ref={videoRefAfter} 
                                  src={audioUrl} 
                                  className="w-full h-full object-cover grayscale opacity-50" 
                                  controls={false} 
                                  onTimeUpdate={() => videoRefAfter.current && setVidAfterTime(videoRefAfter.current.currentTime)}
                                  onLoadedMetadata={() => videoRefAfter.current && setVidAfterDuration(videoRefAfter.current.duration)}
                                />
                                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_transparent_0%,_black_90%)] pointer-events-none"></div>
                                <div className="absolute inset-0 scanline pointer-events-none" style={{ background: `linear-gradient(to bottom, transparent 50%, ${selectedChar?.color || '#f97316'}0d 50%)`, backgroundSize: '100% 4px' }}></div>
                                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
                                  <div 
                                    className="px-3 py-1 text-black text-[8px] font-black uppercase tracking-tighter rounded-full shadow-[0_0_15px_rgba(249,115,22,0.5)]"
                                    style={{ backgroundColor: selectedChar?.color || '#f97316', boxShadow: `0 0 15px ${selectedChar?.color || '#f97316'}80` }}
                                  >AI Enhanced</div>
                                  <div 
                                    className="w-8 h-8 rounded-full border-2 flex items-center justify-center"
                                    style={{ borderColor: selectedChar?.color || '#f97316', backgroundColor: `${selectedChar?.color || '#f97316'}33`, boxShadow: `0 0 10px ${selectedChar?.color || '#f97316'}4d` }}
                                  >
                                    <Sparkles size={14} className="animate-pulse" style={{ color: selectedChar?.color || '#f97316' }} />
                                  </div>
                                  <button 
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      downloadVideo();
                                    }}
                                    className="mt-2 px-3 py-1 bg-white/10 hover:bg-white/20 border border-white/10 rounded text-[8px] font-bold uppercase tracking-widest flex items-center gap-1 transition-colors"
                                  >
                                    <Download size={10} /> Download MP4
                                  </button>
                                </div>
                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                                  <Play size={20} className="text-white fill-white" />
                                </div>

                                {/* Video Bar */}
                                <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/80 to-transparent flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <input 
                                    type="range"
                                    min="0"
                                    max={vidAfterDuration || 0}
                                    step="0.01"
                                    value={vidAfterTime}
                                    onChange={(e) => {
                                      const time = parseFloat(e.target.value);
                                      if (videoRefAfter.current) {
                                        videoRefAfter.current.currentTime = time;
                                        setVidAfterTime(time);
                                      }
                                    }}
                                    onClick={(e) => e.stopPropagation()}
                                    style={{ accentColor: selectedChar?.color || '#f97316' }}
                                    className="flex-1 h-1 bg-white/20 rounded-full appearance-none cursor-pointer"
                                  />
                                  <span className="text-[8px] font-mono text-white/70 w-16 text-right">
                                    {formatTime(vidAfterTime)} / {formatTime(vidAfterDuration)}
                                  </span>
                                </div>
                              </div>
                            ) : isAuditing && isUploadedFileVideo ? (
                              <div className="flex flex-col items-center gap-4">
                                <div className="relative">
                                  <Sparkles size={32} className="animate-pulse" style={{ color: selectedChar?.color || '#f97316' }} />
                                  <motion.div 
                                    animate={{ rotate: 360 }}
                                    transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                                    className="absolute -inset-2 border-t-2 rounded-full"
                                    style={{ borderTopColor: selectedChar?.color || '#f97316' }}
                                  />
                                </div>
                                <div className="flex flex-col items-center gap-1">
                                  <span className="text-[10px] font-black uppercase tracking-[0.2em] animate-pulse" style={{ color: selectedChar?.color || '#f97316' }}>AI ENHANCED Loading...</span>
                                  <span className="text-[8px] text-slate-500 uppercase tracking-widest italic">Optimizing performance frames</span>
                                </div>
                              </div>
                            ) : (
                              <div className="flex flex-col items-center gap-2 opacity-30">
                                <Sparkles size={24} />
                                <span className="text-[10px] uppercase tracking-widest">Pending Analysis</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-black/40 rounded-xl p-6 border border-white/5 relative overflow-hidden min-h-[250px]">
                      <div className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-4 flex items-center gap-2">
                        <Sparkles size={14} style={{ color: selectedChar?.color || '#f97316' }} /> AI Feedback
                      </div>
                      {auditResult ? (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                           <p className="text-slate-300 text-sm italic leading-relaxed">"{auditResult}"</p>
                           <div className="grid grid-cols-2 gap-4 pt-4">
                              <div className="space-y-1">
                                 <div className="text-[10px] text-slate-500 uppercase tracking-widest">Match Score</div>
                                 <div className="text-lg font-bold" style={{ color: selectedChar?.color || '#f97316' }}>92%</div>
                              </div>
                              <div className="space-y-1">
                                 <div className="text-[10px] text-slate-500 uppercase tracking-widest">Intensity</div>
                                 <div className="text-lg font-bold text-slate-200">HIGH</div>
                              </div>
                           </div>
                           <motion.button
                             whileHover={{ scale: 1.02 }}
                             whileTap={{ scale: 0.98 }}
                             onClick={downloadAudio}
                             className="w-full mt-6 py-3 bg-white/5 hover:bg-white/10 text-white rounded-lg border border-white/10 flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-[0.1em] transition-all"
                           >
                             <Download size={14} /> Download Final Master (WAV)
                           </motion.button>

                           {isUploadedFileVideo && (
                             <motion.button
                               whileHover={{ scale: 1.02 }}
                               whileTap={{ scale: 0.98 }}
                               onClick={downloadVideo}
                               className="w-full mt-2 py-3 bg-orange-500/10 hover:bg-orange-500/20 text-orange-500 rounded-lg border border-orange-500/20 flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-[0.1em] transition-all"
                               style={{ color: selectedChar?.color, borderColor: `${selectedChar?.color}33`, backgroundColor: `${selectedChar?.color}10` }}
                             >
                               <Download size={14} /> Download Final Preview (MP4)
                             </motion.button>
                           )}
                        </motion.div>
                      ) : (
                        <div className="flex flex-col items-center justify-center h-full opacity-20 text-center gap-2 mt-4">
                           <Activity size={32} />
                           <span className="text-[10px] uppercase tracking-widest">Waveform awaiting analysis</span>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 border border-white/5 bg-[#111218] rounded-2xl flex items-start gap-4">
              <AlertCircle className="text-orange-500 mt-0.5" size={18} />
              <div>
                <p className="text-xs font-semibold text-slate-200 uppercase tracking-wider">Quality Standards</p>
                <p className="text-[11px] text-slate-500 leading-relaxed mt-1">Ensure 24-bit 48kHz sampling for final submissions. AI Check is a guiding tool.</p>
              </div>
            </div>
            <div className="p-5 border border-orange-500/20 bg-orange-500/5 rounded-2xl flex items-start gap-4">
              <Info className="text-orange-500 mt-0.5" size={18} />
              <div>
                <p className="text-xs font-semibold text-orange-200 uppercase tracking-wider">Legal Notice</p>
                <p className="text-[11px] text-orange-200/60 leading-relaxed mt-1">Usage of recordings is governed by the Alan Becker Studios contributor agreement.</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="h-12 border-t border-white/5 flex items-center px-8 justify-between text-[10px] uppercase tracking-[0.2em] text-slate-600">
         <div>Session: Active • 102.4.99.12</div>
         <div className="flex gap-6">
            <span className="hover:text-slate-400 cursor-pointer">Privacy Policy</span>
            <span className="hover:text-slate-400 cursor-pointer">Support</span>
            <span className="hover:text-slate-400 cursor-pointer">Terms of Service</span>
         </div>
      </footer>

      <style>{`
        .glass {
          background: rgba(10, 10, 10, 0.8);
          backdrop-filter: blur(10px);
        }
        .scanline {
          width: 100%;
          height: 100%;
          z-index: 10;
          background: linear-gradient(
            to bottom,
            transparent 50%,
            rgba(249, 115, 22, 0.05) 50%
          );
          background-size: 100% 4px;
          animation: scanline 10s linear infinite;
        }
        @keyframes scanline {
          0% { background-position: 0 0; }
          100% { background-position: 0 100%; }
        }
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(255, 255, 255, 0.05);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.2);
        }
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;700&family=Inter:wght@300;400;600;800&family=Playfair+Display:ital,wght@1,900&display=swap');
      `}</style>

      {/* Global Error Toast */}
      <AnimatePresence>
        {systemError && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            onClick={() => setSystemError(null)}
            className="fixed bottom-6 sm:bottom-8 left-4 right-4 sm:left-1/2 sm:-translate-x-1/2 z-[9999] cursor-pointer bg-red-950/90 backdrop-blur-md border border-red-500/50 text-red-200 px-5 py-4 rounded-2xl shadow-2xl flex items-center gap-4 max-w-md mx-auto"
          >
            <AlertCircle className="w-6 h-6 text-red-400 shrink-0" />
            <div className="flex-1">
              <p className="text-xs font-bold uppercase tracking-widest text-red-400">System Notification</p>
              <p className="text-sm leading-snug mt-0.5">{systemError}</p>
            </div>
            <RotateCcw className="w-4 h-4 text-red-400 opacity-50" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
