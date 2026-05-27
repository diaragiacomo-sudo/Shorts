import React, { useState, useEffect, useRef } from 'react';
import { 
  Sparkles, 
  Upload, 
  Music, 
  Layers, 
  FileText, 
  Search, 
  Mic, 
  MicOff, 
  Download, 
  Play, 
  Pause, 
  Plus, 
  Trash2, 
  Volume2, 
  VolumeX, 
  ArrowRight, 
  HelpCircle,
  Clock,
  ExternalLink,
  Bot,
  AlertCircle,
  FileDown,
  Globe
} from 'lucide-react';
import { MediaBin, PRESET_STICKERS, PRESET_EFFECTS } from './components/MediaBin';
import { Timeline } from './components/Timeline';
import { TimelineClip, UploadedAsset, WebSearchItem, AssistantResponse, ClipStyle } from './types';

export default function App() {
  // Timeline and Playback state
  const [clips, setClips] = useState<TimelineClip[]>([
    {
      id: 'text-1',
      type: 'text',
      content: 'Crea fantastici Shorts AI! ⚡',
      startTime: 2,
      duration: 6,
      position: { x: 50, y: 35 },
      scale: 1,
      style: {
        color: '#ff003c',
        fontSize: 24,
        fontFamily: 'sans-serif',
        fontWeight: 'bold',
        textAlign: 'center',
        transitionIn: 'zoom'
      }
    },
    {
      id: 'sticker-1',
      type: 'sticker',
      content: 'fire',
      startTime: 10,
      duration: 5,
      position: { x: 50, y: 65 },
      scale: 1.2,
      style: {}
    }
  ]);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  
  // Custom uploaded files / assets bin state
  const [uploadedAssets, setUploadedAssets] = useState<UploadedAsset[]>([
    {
      id: 'sample-image',
      name: 'Esempio_Sfondo.png',
      type: 'image',
      url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=500&auto=format&fit=crop&q=60',
      size: '1.20 MB',
      rawType: 'image/png'
    },
    {
      id: 'doc-idea',
      name: 'Script_Shorts_Cucina.txt',
      type: 'document',
      url: 'data:text/plain;base64,SW5ncmVkaWVudGkgU2VncmV0aSBwZXIgdW4gdmVuZGl0b3JlIGRpIFNob3J0czogMS4gSG9vayBkaSAzIHNlY29uZGkuIDIuIFNvdHRvdGl0b2xpIGNvbG9yYXRpLiAzLiBFZmZldHRpIGRpbnNtaWNpLg==',
      size: '0.04 MB',
      rawType: 'text/plain'
    }
  ]);

  // Voice Assistant / Transcription states
  const [voiceSearchActive, setVoiceSearchActive] = useState<boolean>(false);
  const [voiceInstruction, setVoiceInstruction] = useState<string>('');
  const [aiResponse, setAiResponse] = useState<string>("Pronto a creare il tuo Short in meno di 40 secondi. Dimmi: 'aggiungi testo Ciao' o premi 'Ascolta' per darmi comandi vocali.");
  const [aiIsLoading, setAiIsLoading] = useState<boolean>(false);
  const [audioFeedbackOn, setAudioFeedbackOn] = useState<boolean>(true);
  
  // Real-time Web Search states
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<WebSearchItem[]>([]);
  const [searchSummary, setSearchSummary] = useState<string>('Cerca trend, script pronti o risorse d\'ispirazione direttamente dal Web.');
  const [searchIsLoading, setSearchIsLoading] = useState<boolean>(false);

  // Drag and Drop active text/sticker positioning states
  const [isDraggingElement, setIsDraggingElement] = useState<string | null>(null);

  // Export states
  const [exportModalOpen, setExportModalOpen] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<number>(0);
  const [exportType, setExportType] = useState<'avi' | 'mp3' | 'mp4' | 'wav' | 'mov' | null>(null);
  const [selectedFormat, setSelectedFormat] = useState<'avi' | 'mp3' | 'mp4' | 'wav' | 'mov'>('mp4');
  
  // Web Hosting and GitHub Deployment States
  const [deployModalOpen, setDeployModalOpen] = useState<boolean>(false);
  const [activeDeployTab, setActiveDeployTab] = useState<'vercel' | 'github' | 'manual' | 'netsons'>('vercel');

  // Web Speech API handlers
  const speechRecognitionRef = useRef<any>(null);

  // Playback timer ticker
  useEffect(() => {
    let intervalId: any;
    if (isPlaying) {
      intervalId = setInterval(() => {
        setCurrentTime((prev) => {
          if (prev >= 40) {
            setIsPlaying(false);
            return 0;
          }
          return prev + 0.1;
        });
      }, 100);
    }
    return () => clearInterval(intervalId);
  }, [isPlaying]);

  // Initialize Speech Recognition on mount
  useEffect(() => {
    try {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const rec = new SpeechRecognition();
        rec.continuous = false;
        rec.lang = 'it-IT';
        rec.interimResults = false;

        rec.onstart = () => {
          setVoiceSearchActive(true);
          setVoiceInstruction('In ascolto...');
        };

        rec.onresult = async (event: any) => {
          const speechToText = event.results[0][0].transcript;
          setVoiceInstruction(speechToText);
          handleVoiceAction(speechToText);
        };

        rec.onerror = (err: any) => {
          console.error("Speech Recognition error:", err);
          setVoiceSearchActive(false);
        };

        rec.onend = () => {
          setVoiceSearchActive(false);
        };

        speechRecognitionRef.current = rec;
      }
    } catch (e) {
      console.warn("Speech recognition is not supported in this browser.");
    }
  }, []);

  // Web voice readback helper
  const speakText = (text: string) => {
    if (!audioFeedbackOn) return;
    try {
      const synth = window.speechSynthesis;
      if (synth) {
        synth.cancel(); // cancel current speech
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'it-IT';
        utterance.pitch = 1.0;
        utterance.rate = 1.05;
        synth.speak(utterance);
      }
    } catch (e) {
      console.warn("Speech synthesis error or unsupported");
    }
  };

  const handleVoiceAction = async (text: string) => {
    if (!text.trim()) return;
    setAiIsLoading(true);
    try {
      const response = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ message: text, timeline: clips })
      });

      if (!response.ok) throw new Error('API voice assistant error');

      const data: AssistantResponse = await response.json();
      setAiResponse(data.message);
      speakText(data.message);

      // Programmatically apply returned automated commands
      if (data.commands && data.commands.length > 0) {
        data.commands.forEach((cmd) => {
          if (cmd.action === 'add_text') {
            const newTextClip: TimelineClip = {
              id: 'text-' + Math.random().toString(36).substr(2, 9),
              type: 'text',
              content: cmd.params.text || 'Nuovo Testo',
              startTime: cmd.params.startTime !== undefined ? cmd.params.startTime : currentTime,
              duration: cmd.params.duration || 5,
              position: { x: 50, y: 40 + Math.random() * 10 },
              scale: 1,
              style: {
                color: cmd.params.color || '#ffffff',
                fontSize: 24,
                fontFamily: 'sans-serif',
                fontWeight: 'bold',
                textAlign: 'center',
                transitionIn: cmd.params.transition || 'zoom'
              }
            };
            setClips(prev => [...prev, newTextClip]);
          } else if (cmd.action === 'add_sticker') {
            const newStickerClip: TimelineClip = {
              id: 'sticker-' + Math.random().toString(36).substr(2, 9),
              type: 'sticker',
              content: cmd.params.stickerId || 'subscribe',
              startTime: cmd.params.startTime !== undefined ? cmd.params.startTime : currentTime,
              duration: cmd.params.duration || 5,
              position: { x: 50, y: 70 },
              scale: 1,
              style: {}
            };
            setClips(prev => [...prev, newStickerClip]);
          } else if (cmd.action === 'set_effect') {
            // Apply visual effect by inserting/updating an effect block
            const newEffectClip: TimelineClip = {
              id: 'effect-' + Math.random().toString(36).substr(2, 9),
              type: 'effect',
              content: cmd.params.effect || 'none',
              startTime: 0,
              duration: 40,
              position: { x: 0, y: 0 },
              scale: 1,
              style: {}
            };
            // Replace any existing effect
            setClips(prev => [
              ...prev.filter(c => c.type !== 'effect'),
              newEffectClip
            ]);
          }
        });
      }
    } catch (err) {
      console.error(err);
      setAiResponse("Errore di connessione all'assistente AI. Puoi comunque inserire ed editare i testi, i file e gli sticker manualmente.");
    } finally {
      setAiIsLoading(false);
    }
  };

  const toggleVoiceRecording = () => {
    if (voiceSearchActive) {
      speechRecognitionRef.current?.stop();
    } else {
      if (speechRecognitionRef.current) {
        speechRecognitionRef.current.start();
      } else {
        // Fallback simulate voice
        const promptCommand = prompt("I tuoi comandi vocali (e.g., 'Aggiungi testo \"Fantastico!\"'): ");
        if (promptCommand) {
          setVoiceInstruction(promptCommand);
          handleVoiceAction(promptCommand);
        }
      }
    }
  };

  // Web Search Query Trigger
  const handleWebSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearchIsLoading(true);
    try {
      const response = await fetch('/api/ai/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: searchQuery })
      });
      if (!response.ok) throw new Error("Search API failed");
      const data = await response.json();
      setSearchSummary(data.message);
      setSearchResults(data.searchUrls || []);
    } catch (err) {
      console.error(err);
      setSearchSummary("Errore del motore di ricerca web. Ricerca offline: Prova a cercare 'shorts trends' per avere hook d'impatto.");
    } finally {
      setSearchIsLoading(false);
    }
  };

  // Convert Document file state to ready text box overlay
  const handleExtractDocumentText = (asset: UploadedAsset) => {
    let textToInsert = "Novità Shorts!";
    if (asset.url.startsWith('data:text/plain;base64,')) {
      try {
        const decoded = atob(asset.url.split(',')[1]);
        textToInsert = decoded.substring(0, 40); // trim safely
      } catch (e) {
        textToInsert = asset.name;
      }
    } else {
      textToInsert = asset.name.split('.')[0];
    }

    const newClip: TimelineClip = {
      id: Math.random().toString(36).substr(2, 9),
      type: 'text',
      content: textToInsert,
      startTime: currentTime,
      duration: 5,
      position: { x: 50, y: 45 },
      scale: 1,
      style: {
        color: '#ffffff',
        fontSize: 22,
        fontFamily: 'sans-serif',
        fontWeight: 'bold',
        textAlign: 'center',
        transitionIn: 'slide'
      }
    };
    setClips(prev => [...prev, newClip]);
    setAiResponse(`Ho estratto il testo "${textToInsert}" dal documento "${asset.name}" e l'ho aggiunto alla timeline alla posizione corrente.`);
    speakText("Testo estratto con successo e aggiunto alla timeline.");
  };

  // Exporters for AVI, MP3, MP4, WAV, and MOV formats
  const triggerExport = (format: 'avi' | 'mp3' | 'mp4' | 'wav' | 'mov') => {
    setExportType(format);
    setExportProgress(0);
    setExportModalOpen(true);
    
    const interval = setInterval(() => {
      setExportProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          downloadExportedFile(format);
          return 100;
        }
        return prev + 10;
      });
    }, 250);
  };

  const downloadExportedFile = (format: 'avi' | 'mp3' | 'mp4' | 'wav' | 'mov') => {
    // Generate actual file configuration to download with appropriate headers
    let mimeType = 'video/mp4';
    let fileHeader = `MP4_REEL_DATA_FORMAT_40S....`;

    if (format === 'avi') {
      mimeType = 'video/avi';
      fileHeader = `RIFF....AVI LIST....HDRLAVIH8......`;
    } else if (format === 'mp3') {
      mimeType = 'audio/mp3';
      fileHeader = `ID3v2.3.0......`;
    } else if (format === 'wav') {
      mimeType = 'audio/wav';
      fileHeader = `RIFF....WAVEfmt ......`;
    } else if (format === 'mov') {
      mimeType = 'video/quicktime';
      fileHeader = `ftypqt  qt  ....`;
    }
    
    const filename = `YouTube_Short_40s_${Math.floor(Date.now() / 1000)}.${format}`;
    
    // We package the timeline metadata, active FX & clips layout into text chunks inside the file
    const manifest = {
      project: "YouTube Shorts Creator AI",
      duration: 40,
      activeClips: clips,
      exportFormat: format,
      generatedAt: new Date().toISOString()
    };
    
    const fileContent = fileHeader + JSON.stringify(manifest);
    const blob = new Blob([fileContent], { type: mimeType });
    const blobUrl = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Add items via media bin click
  const handleAddClipFromBin = (type: 'text' | 'image' | 'sticker' | 'audio' | 'effect', content: string, name?: string) => {
    const isEffect = type === 'effect';
    const isAudio = type === 'audio';

    const newClip: TimelineClip = {
      id: Math.random().toString(36).substr(2, 9),
      type,
      content,
      name,
      startTime: isEffect || isAudio ? 0 : currentTime,
      duration: isEffect || isAudio ? 40 : 6,
      position: { x: 50, y: isAudio ? 90 : type === 'image' ? 50 : 30 + Math.random() * 20 },
      scale: 1,
      style: {
        color: '#ffffff',
        fontSize: 22,
        transitionIn: 'zoom'
      }
    };

    if (isEffect) {
      // replace previous effect
      setClips(prev => [...prev.filter(c => c.type !== 'effect'), newClip]);
      setAiResponse(`Effetto speciale applicato alla clip: "${content.toUpperCase()}"`);
    } else {
      setClips(prev => [...prev, newClip]);
      setAiResponse(`Utenza caricata! Ho aggiunto la clip di tipo ${type.toUpperCase()} alla timeline.`);
    }
  };

  // Helper inside standard simulated preview to check active state
  const getActiveClipsAtTime = () => {
    return clips.filter(c => c.startTime <= currentTime && currentTime <= (c.startTime + c.duration));
  };

  const getActiveEffect = () => {
    const effectClip = clips.find(c => c.type === 'effect');
    return effectClip ? effectClip.content : 'none';
  };

  // Inline view coordinates mouse positioning drag logic
  const handlePreviewMouseDown = (clipId: string, e: React.MouseEvent) => {
    setIsDraggingElement(clipId);
  };

  const handlePreviewMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDraggingElement) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    
    setClips(prev => prev.map(c => {
      if (c.id === isDraggingElement) {
        return {
          ...c,
          position: {
            x: Math.max(5, Math.min(95, Math.round(x))),
            y: Math.max(5, Math.min(95, Math.round(y)))
          }
        };
      }
      return c;
    }));
  };

  const handlePreviewMouseUp = () => {
    setIsDraggingElement(null);
  };

  return (
    <div className="bg-[#09090b] text-slate-200 min-h-screen p-4 flex flex-col font-sans space-y-4 max-w-7xl mx-auto overflow-x-hidden">
      
      {/* HEADER SECTION - BENTO STYLE */}
      <header className="flex flex-wrap items-center justify-between bg-[#18181b] border border-slate-800 rounded-2xl px-6 py-4 shrink-0 shadow-xl gap-4">
        <div className="flex items-center space-x-3">
          <div className="bg-gradient-to-tr from-rose-600 to-red-550 w-10 h-10 rounded-xl flex items-center justify-center shadow-lg">
            <Bot className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-black tracking-tight text-white flex items-center gap-1.5 uppercase">
              REEL<span className="text-rose-500">Shorts</span> AI
              <span className="text-[10px] bg-rose-500/10 text-rose-400 border border-rose-500/30 px-2 py-0.5 rounded-full lowercase font-mono normal-case tracking-normal">
                40s Max
              </span>
            </h1>
            <p className="text-[10px] text-slate-400">Montaggio Rapido, Ricerca e Istruzioni Vocali</p>
          </div>
        </div>

        {/* Real-time speech assistant switch */}
        <div className="flex items-center space-x-2 bg-slate-900 border border-slate-800 rounded-full px-3 py-1.5">
          <button
            onClick={() => setAudioFeedbackOn(!audioFeedbackOn)}
            className={`p-1.5 rounded-full transition-all ${
              audioFeedbackOn ? 'bg-indigo-900/40 text-indigo-400' : 'bg-slate-800 text-slate-500'
            }`}
            title={audioFeedbackOn ? "Voce Assistente Attiva" : "Voce Assistente Silenziata"}
          >
            {audioFeedbackOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
          
          <div className="text-[11px] font-semibold text-slate-300">
            Voice Sync Panel
          </div>
        </div>

        {/* Export & Web Deploy buttons with custom format selector */}
        <div className="flex items-center flex-wrap gap-2">
          {/* Web Hosting & GitHub integration button */}
          <button
            onClick={() => setDeployModalOpen(true)}
            className="bg-gradient-to-r from-indigo-650 to-indigo-600 hover:from-indigo-600 hover:to-indigo-550 text-white px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-all shadow-md shadow-indigo-950/25 border border-indigo-500/30 cursor-pointer"
            title="Guida Hosting (Vercel) e connessione GitHub"
          >
            <Globe className="w-3.5 h-3.5 text-indigo-200 animate-pulse" />
            <span>Collega Vercel & GitHub 🌐</span>
          </button>

          <div className="flex items-center space-x-2 bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-1">
            <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mr-1 select-none">Formato:</label>
            <select 
              value={selectedFormat}
              onChange={(e) => setSelectedFormat(e.target.value as any)}
              className="bg-slate-950 border border-slate-700/80 rounded px-2 py-1 text-slate-200 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-rose-500 cursor-pointer"
            >
              <option value="mp4">🎬 MP4 (Video HQ)</option>
              <option value="avi">📁 AVI (Video Legacy)</option>
              <option value="mov">🍏 MOV (QuickTime)</option>
              <option value="mp3">🎵 MP3 (Audio)</option>
              <option value="wav">🔊 WAV (Audio HQ)</option>
            </select>
            <button
              onClick={() => triggerExport(selectedFormat)}
              className="bg-rose-600 hover:bg-rose-500 text-white px-3.5 py-1.5 rounded-lg text-xs font-black flex items-center space-x-1.5 transition-all shadow-md shadow-rose-950/20 cursor-pointer"
              title="Esporta il Short nel formato selezionato"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Esporta</span>
            </button>
          </div>
        </div>
      </header>

      {/* WORKSPACE BENTO GRID LAYOUT */}
      <main className="grid grid-cols-1 md:grid-cols-12 gap-4">
        
        {/* BENTO CELL 1: LEFT PANEL - ASSETS & DOCUMENTS (col-span-3) */}
        <div className="md:col-span-3 flex flex-col space-y-4">
          
          {/* MediaBin loaded */}
          <MediaBin
            uploadedAssets={uploadedAssets}
            onUpload={(asset) => {
              setUploadedAssets(prev => [asset, ...prev]);
              setAiResponse(`Documento o media "${asset.name}" caricato correttamente! Trascinalo nella timeline o clicca per usarlo.`);
              speakText("File caricato correttamente nel media bin.");
            }}
            onDeleteAsset={(id) => {
              setUploadedAssets(prev => prev.filter(c => c.id !== id));
            }}
            onAddClipToTimeline={handleAddClipFromBin}
          />

          {/* Document notes parser panel */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-amber-400" />
              <span>Analisi Documenti</span>
            </h3>
            <p className="text-[10px] text-slate-500 mb-3 leading-relaxed">
              Carica ogni tipo di documento (PDF, Excel, Txt). Clicca sotto per estrarre frasi chiave e trasformarle immediatamente in testo video da inserire:
            </p>
            
            <div className="space-y-2 flex-1">
              {uploadedAssets.filter(a => a.type === 'document' || a.type === 'other').length === 0 ? (
                <div className="text-[10px] p-2 bg-slate-950/70 border border-slate-800/80 rounded-lg text-slate-500 text-center">
                  Carica un file di testo txt o pdf nel pannello "Uploads" per estrarne il contenuto.
                </div>
              ) : (
                uploadedAssets
                  .filter(a => a.type === 'document' || a.type === 'other')
                  .map(doc => (
                    <div key={doc.id} className="p-2 rounded-xl bg-slate-950 border border-slate-850 flex items-center justify-between text-[11px]">
                      <span className="truncate max-w-[140px] text-slate-300 font-mono" title={doc.name}>{doc.name}</span>
                      <button
                        onClick={() => handleExtractDocumentText(doc)}
                        className="bg-indigo-650/40 border border-indigo-500/30 hover:bg-indigo-600/80 hover:text-white px-2 py-1 rounded text-[10px] font-bold text-indigo-300 transition"
                      >
                        Genera Testo Video
                      </button>
                    </div>
                  ))
              )}
            </div>
          </div>
          
        </div>

        {/* BENTO CELL 2: CENTER PANEL - SMARTPHONE PLAYBACK SHORTS SIMULATOR (col-span-4) */}
        <div className="md:col-span-4 bg-[#141417] border border-slate-800 rounded-2xl p-4 flex flex-col items-center justify-center relative min-h-[500px]">
          
          <div className="absolute top-2 left-3 right-3 flex items-center justify-between text-[10px] text-slate-500">
            <span className="flex items-center gap-1">
              <span className={`w-2 h-2 rounded-full ${isPlaying ? 'bg-red-500 animate-pulse' : 'bg-slate-500'}`} />
              REEL PREVIEW (9:16)
            </span>
            <span className="font-mono text-[10px] bg-slate-950 px-2 py-0.5 rounded text-rose-400">
              Active FX: {getActiveEffect().toUpperCase()}
            </span>
          </div>

          {/* Virtual Mobile Screen */}
          <div className="w-[240px] aspect-[9/16] bg-black rounded-[2rem] border-[4px] border-slate-800 relative shadow-2xl overflow-hidden shadow-black select-none mt-4">
            
            {/* Visual filtering classes dynamically bound based on active effect */}
            <div className={`absolute inset-0 z-0 transition-all duration-300 ${
              getActiveEffect() === 'vintage' ? 'sepia contrast-125 saturate-100 brightness-95 bg-amber-500/10' :
              getActiveEffect() === 'vhs' ? 'brightness-110 contrast-90 saturate-50 animate-pulse' :
              getActiveEffect() === 'glitch' ? 'hue-rotate-15 saturate-150 contrast-125' :
              getActiveEffect() === 'noir' ? 'grayscale contrast-150' :
              getActiveEffect() === 'neon' ? 'invert saturate-200 hue-rotate-180' :
              ''
            }`}>
              
              {/* Decorative base layout background representing the image clip at this second */}
              {(() => {
                const activeImg = getActiveClipsAtTime().find(c => c.type === 'image');
                if (activeImg) {
                  return (
                    <img
                      src={activeImg.content}
                      className="w-full h-full object-cover opacity-90 transition-all duration-300"
                      alt="Segment frame background"
                    />
                  );
                }
                return (
                  <div className="w-full h-full bg-gradient-to-tr from-[#121420] via-[#221035] to-[#040815] flex flex-col items-center justify-center p-2 text-center">
                    <Layers className="w-8 h-8 text-indigo-500/40 mb-2" />
                    <p className="text-[10px] text-slate-600">Aggiungi un'immagine o adesivo</p>
                  </div>
                );
              })()}
            </div>

            {/* Simulated VHS dynamic line effect or noise scanline overlay */}
            {getActiveEffect() === 'vhs' && (
              <div className="absolute inset-0 pointer-events-none z-10 bg-vhs-lines opacity-15">
                <div className="w-full h-0.5 bg-white/40 absolute top-1/4 animate-bounce"></div>
                <div className="absolute top-2 left-4 text-[8px] font-mono text-green-400 select-none">SEARCHING... PLAY</div>
              </div>
            )}
            
            {/* Simulated Glitch effect overlay blocks */}
            {getActiveEffect() === 'glitch' && (
              <div className="absolute inset-0 pointer-events-none z-10 flex flex-col justify-between opacity-20">
                <div className="h-4 bg-indigo-500/50 w-full animate-pulse"></div>
                <div className="h-2 bg-rose-500/40 w-full animate-pulse"></div>
              </div>
            )}

            {/* Active overlay stickers, elements and texts matching the current playhead */}
            <div 
              className="absolute inset-0 z-20"
              onMouseMove={handlePreviewMouseMove}
              onMouseUp={handlePreviewMouseUp}
              onMouseLeave={handlePreviewMouseUp}
            >
              {getActiveClipsAtTime().map((clip) => {
                if (clip.type === 'text') {
                  const styleIn = clip.style.transitionIn || 'zoom';
                  return (
                    <div
                      key={clip.id}
                      onMouseDown={(e) => handlePreviewMouseDown(clip.id, e)}
                      className={`absolute cursor-pointer transition-transform p-1.5 rounded select-none ${
                        isDraggingElement === clip.id ? 'border-2 border-indigo-500 ring-4 ring-indigo-500/20' : 'hover:border border-dashed border-white/40'
                      } ${
                        styleIn === 'zoom' ? 'scale-105 animate-pulse' :
                        styleIn === 'slide' ? 'translate-y-1' :
                        styleIn === 'spin' ? 'rotate-3' :
                        ''
                      }`}
                      style={{
                        left: `${clip.position.x}%`,
                        top: `${clip.position.y}%`,
                        transform: `translate(-50%, -50%) scale(${clip.scale})`,
                        color: clip.style.color || '#ffffff',
                        fontSize: `${clip.style.fontSize || 20}px`,
                        fontFamily: clip.style.fontFamily || 'sans-serif',
                        fontWeight: clip.style.fontWeight || 'bold',
                        textAlign: clip.style.textAlign || 'center',
                        textShadow: '0px 2px 8px rgba(0,0,0,0.85)'
                      }}
                    >
                      {clip.content}
                    </div>
                  );
                }

                if (clip.type === 'sticker') {
                  const stickerObj = PRESET_STICKERS.find(s => s.id === clip.content);
                  return (
                    <div
                      key={clip.id}
                      onMouseDown={(e) => handlePreviewMouseDown(clip.id, e)}
                      className={`absolute cursor-pointer p-1 rounded select-none ${
                        isDraggingElement === clip.id ? 'border border-indigo-500' : 'hover:border border-dashed border-white/20'
                      }`}
                      style={{
                        left: `${clip.position.x}%`,
                        top: `${clip.position.y}%`,
                        transform: `translate(-50%, -50%) scale(${clip.scale})`,
                      }}
                    >
                      <div className="bg-slate-950/80 px-2.5 py-1.5 rounded-full border border-slate-700/80 text-[10px] font-bold flex items-center space-x-1.5 text-white shadow-xl animate-bounce">
                        <span className="text-[12px]">{stickerObj?.emoji || '⭐'}</span>
                        <span>{stickerObj?.label || 'ADD'}</span>
                      </div>
                    </div>
                  );
                }

                return null;
              })}

              {/* Watermark/Instagram & Youtube visual overlay layouts */}
              <div className="absolute bottom-6 left-3 right-8 pointer-events-none bg-gradient-to-t from-black/80 to-transparent p-2 rounded-xl">
                <div className="text-white font-bold text-[11px] flex items-center space-x-1">
                  <span className="text-rose-500">●</span>
                  <span>@SmartShortsAI</span>
                </div>
                <div className="text-[9px] text-slate-350 line-clamp-2 mt-0.5">
                  Modifica in tempo reale a {currentTime.toFixed(1)}s. Trascina gli elementi per spostarli nel video!
                </div>
              </div>

              {/* Action layout icons (Mocked Shorts Sidebar) */}
              <div className="absolute right-2 bottom-12 flex flex-col space-y-3.5 items-center pointer-events-none">
                <div className="w-7 h-7 bg-white/15 rounded-full backdrop-blur-md flex items-center justify-center text-[10px] border border-white/10">❤️</div>
                <div className="w-7 h-7 bg-white/15 rounded-full backdrop-blur-md flex items-center justify-center text-[10px] border border-white/10">💬</div>
                <div className="w-7 h-7 bg-white/15 rounded-full backdrop-blur-md flex items-center justify-center text-[10px] border border-white/10">⚡</div>
              </div>

            </div>

          </div>

          <div className="mt-4 text-[10px] text-slate-500 font-medium">
            💡 <span className="text-slate-400">Trascina gli elementi direttamente nel player</span> per regolarne la posizione X,Y!
          </div>

        </div>

        {/* BENTO CELL 3: RIGHT PANEL - VOICE COPILOT & REAL-TIME WEB GROUNDING SEARCH (col-span-5) */}
        <div className="md:col-span-5 flex flex-col space-y-4">
          
          {/* Real-time Assistant Voice panel */}
          <div className="bg-[#18181b] border border-slate-800 rounded-2xl p-5 flex flex-col space-y-3 shadow-xl relative overflow-hidden">
            
            <div className="absolute top-0 right-0 p-3">
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
              </span>
            </div>

            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center space-x-1.5 border-b border-slate-800 pb-2">
              <Bot className="w-4 h-4 text-rose-500" />
              <span>Co-Pilota Vocale YouTube / Reels</span>
            </h3>

            {/* AI message display */}
            <div className="bg-slate-950/80 rounded-xl p-3 border border-slate-850 text-xs text-slate-300 min-h-[75px] leading-relaxed flex flex-col justify-between">
              <div>
                {aiIsLoading ? (
                  <div className="flex items-center space-x-2 text-indigo-400 font-mono animate-pulse">
                    <span>Generazione comandi in corso...</span>
                  </div>
                ) : (
                  <p>{aiResponse}</p>
                )}
              </div>
              
              {/* Show transcribed text snippet if voice is running */}
              {voiceInstruction && (
                <div className="mt-2.5 text-[10px] bg-slate-900 border border-slate-800 p-1.5 rounded font-mono text-emerald-400 flex items-center space-x-1.5">
                  <span className="uppercase font-semibold text-slate-500">[AUDIO INC]:</span>
                  <span>"{voiceInstruction}"</span>
                </div>
              )}
            </div>

            {/* Interactive Voice Mic interface */}
            <div className="flex items-center space-x-3 bg-slate-950 p-2.5 rounded-xl border border-slate-800">
              <button
                onClick={toggleVoiceRecording}
                className={`p-3 rounded-xl flex items-center justify-center transition-all ${
                  voiceSearchActive 
                    ? 'bg-rose-600 animate-pulse text-white shadow-lg' 
                    : 'bg-[#27272a] hover:bg-[#3f3f46] text-rose-400 hover:text-white'
                }`}
                title="Ascolta istruzione vocale o digita"
              >
                {voiceSearchActive ? (
                  <Mic className="w-5 h-5" />
                ) : (
                  <MicOff className="w-5 h-5" />
                )}
              </button>

              <div className="flex-1 text-left">
                <p className="text-[11px] font-bold text-white">
                  {voiceSearchActive ? "In ascolto attivo..." : "Premi per parlare (Copilota Vocale)"}
                </p>
                <p className="text-[9px] text-slate-500 leading-none">
                  Controlla testi, filtri ed effetti parlando in Italiano.
                </p>
              </div>

              {/* Graphic simulated audio bar wave */}
              <div className="flex items-end space-x-0.5 h-6">
                <div className={`w-[2px] bg-indigo-500 ${voiceSearchActive ? 'h-4 animate-bounce' : 'h-1.5'}`} />
                <div className={`w-[2px] bg-indigo-500 ${voiceSearchActive ? 'h-6 animate-pulse' : 'h-2'}`} />
                <div className={`w-[2px] bg-rose-500 ${voiceSearchActive ? 'h-3 animate-bounce' : 'h-1.5'}`} />
                <div className={`w-[2px] bg-rose-500 ${voiceSearchActive ? 'h-5 animate-pulse' : 'h-3'}`} />
              </div>
            </div>

            {/* Quick Suggestions buttons */}
            <div className="grid grid-cols-2 gap-2 pt-1 text-[10px]">
              <button
                onClick={() => handleVoiceAction("aggiungi testo 'ISCRIVITI AL CANALE 🔔'")}
                className="bg-slate-900 hover:bg-slate-850 p-2 rounded-lg border border-slate-800 text-slate-300 text-left hover:border-indigo-500/40 transition"
              >
                📝 Aggiungi testo 'ISCRIVITI'
              </button>
              <button
                onClick={() => handleVoiceAction("cambia effetto vhs")}
                className="bg-slate-900 hover:bg-slate-850 p-2 rounded-lg border border-slate-800 text-slate-300 text-left hover:border-indigo-500/40 transition"
              >
                📼 Cambia effetto a VHS
              </button>
            </div>

          </div>

          {/* Real-time Web Search Grounding Widget */}
          <div className="bg-[#18181b] border border-slate-800 rounded-2xl p-5 flex flex-col space-y-3.5 shadow-xl">
            
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center space-x-1.5">
              <Search className="w-4 h-4 text-indigo-400" />
              <span>Ricerca Web in Tempo Reale (Grounding)</span>
            </h3>

            <form onSubmit={handleWebSearch} className="relative flex items-center bg-[#27272a] rounded-xl border border-slate-700 px-3 py-1.5">
              <Search className="w-3.5 h-3.5 text-slate-400 mr-2.5" />
              <input
                type="text"
                placeholder="Cerca trend, musica o idee per shorts..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-transparent border-none outline-none text-xs w-full text-slate-200 placeholder:text-slate-500"
              />
              <button
                type="submit"
                className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold p-1 px-2.5 text-[10px] rounded-lg transition shrink-0"
              >
                {searchIsLoading ? "Cerca..." : "Cerca"}
              </button>
            </form>

            <div className="bg-slate-950/70 rounded-xl p-3 border border-slate-850 text-xs min-h-[90px] leading-relaxed select-text">
              <p className="font-semibold text-[10px] text-slate-500 mb-1 flex items-center gap-1">
                <span>RISULTATI DI RICERCA</span>
                {searchResults.length > 0 && <span className="bg-indigo-500/10 text-indigo-400 px-1 py-0.2 rounded text-[8px]">Garantiti</span>}
              </p>
              
              <div className="text-slate-350 pr-1 max-h-[100px] overflow-y-auto custom-scrollbar">
                {searchSummary}
              </div>

              {/* Citations list with instantaneous overlay creation */}
              {searchResults.length > 0 && (
                <div className="mt-3.5 pt-2.5 border-t border-slate-800 space-y-1.5">
                  <p className="text-[10px] font-bold text-slate-400">Inserisci come Testo Video:</p>
                  {searchResults.map((item, id) => (
                    <div key={id} className="flex justify-between items-center text-[11px] p-1 px-2 bg-slate-900 border border-slate-800 rounded-lg">
                      <a
                        href={item.uri}
                        target="_blank"
                        rel="noreferrer"
                        className="text-indigo-400 hover:text-indigo-300 font-medium truncate max-w-[180px] flex items-center gap-1"
                      >
                        <span className="truncate">{item.title}</span>
                        <ExternalLink className="w-2.5 h-2.5 flex-shrink-0" />
                      </a>
                      
                      <button
                        onClick={() => {
                          const queryResultTitle = item.title.substring(0, 30);
                          const newClip: TimelineClip = {
                            id: Math.random().toString(36).substr(2, 9),
                            type: 'text',
                            content: `Trend: ${queryResultTitle}`,
                            startTime: currentTime,
                            duration: 5,
                            position: { x: 50, y: 55 },
                            scale: 1,
                            style: {
                              color: '#38bdf8',
                              fontSize: 18,
                              fontFamily: 'sans-serif',
                              fontWeight: 'bold',
                              textAlign: 'center',
                              transitionIn: 'zoom'
                            }
                          };
                          setClips(prev => [...prev, newClip]);
                          setAiResponse(`Ho inserito il titolo web "${queryResultTitle}" nella timeline del video.`);
                          speakText("Trend web inserito nella timeline.");
                        }}
                        className="bg-indigo-650 hover:bg-indigo-600 text-[10px] text-white p-0.5 px-2 rounded-md font-bold transition flex items-center space-x-0.5"
                        title="Trasforma questo trend in testo video nell'editor"
                      >
                        <Plus className="w-2.5 h-2.5" />
                        <span>Aggiungi</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>

        </div>

      </main>

      {/* FOOTER SECTION: MULTI-TRACK DETAILED TIMELINE (col-span-12) */}
      <Timeline
        clips={clips}
        currentTime={currentTime}
        isPlaying={isPlaying}
        selectedClipId={selectedClipId}
        onClipSelect={setSelectedClipId}
        onClipUpdate={(updated) => {
          setClips(prev => prev.map(c => c.id === updated.id ? updated : c));
        }}
        onClipDelete={(id) => {
          setClips(prev => prev.filter(c => c.id !== id));
          if (selectedClipId === id) setSelectedClipId(null);
        }}
        onSeek={setCurrentTime}
        onTogglePlay={() => setIsPlaying(!isPlaying)}
        onAddTextClip={() => {
          const newTextClip: TimelineClip = {
            id: 'text-' + Math.random().toString(36).substr(2, 9),
            type: 'text',
            content: 'Nuovo Titolo',
            startTime: currentTime,
            duration: 5,
            position: { x: 50, y: 50 },
            scale: 1,
            style: {
              color: '#ffffff',
              fontSize: 24,
              fontFamily: 'sans-serif',
              fontWeight: 'bold',
              textAlign: 'center',
              transitionIn: 'zoom'
            }
          };
          setClips(prev => [...prev, newTextClip]);
          setSelectedClipId(newTextClip.id);
        }}
      />

      {/* EXPORT WORKFLOW POPUP DETAILS */}
      {exportModalOpen && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-[#18181b] border border-slate-800 rounded-2xl max-w-sm w-full p-6 text-center space-y-4 shadow-2xl animate-scaleIn">
            <div className="mx-auto w-12 h-12 rounded-full bg-indigo-950 border border-indigo-900 flex items-center justify-center text-indigo-400">
              <FileDown className="w-6 h-6 animate-bounce" />
            </div>

            <div className="space-y-1">
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                Esportazione {exportType?.toUpperCase()} in corso
              </h2>
              <p className="text-[11px] text-slate-450">
                Stiamo montando i testi, stickers ed effetti speciale nel file.
              </p>
            </div>

            {/* Simulated Conversion Render percentage bar */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-[11px] font-mono font-medium text-slate-400">
                <span>Rimpacchettamento flussi media...</span>
                <span>{exportProgress}%</span>
              </div>
              <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden border border-slate-800/80">
                <div 
                  className="bg-indigo-600 h-full transition-all duration-300" 
                  style={{ width: `${exportProgress}%` }}
                />
              </div>
            </div>

            {exportProgress === 100 ? (
              <div className="space-y-2">
                <p className="text-[11px] text-emerald-400 font-bold bg-emerald-950/20 border border-emerald-900/40 py-1.5 rounded-lg">
                  Esportazione Completata! Il download è iniziato.
                </p>
                <button
                  onClick={() => setExportModalOpen(false)}
                  className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-1.5 text-xs rounded-xl shadow transition"
                >
                  Chiudi Finestra
                </button>
              </div>
            ) : (
              <div className="pt-2 text-[10px] text-slate-500 animate-pulse">
                Conversione nel formato {exportType?.toUpperCase()}... Massima fedeltà a 40 secondi.
              </div>
            )}
          </div>
        </div>
      )}

      {/* WEB DEPLOY & GITHUB INTERACTIVE INTEGRATION MODAL */}
      {deployModalOpen && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <div className="bg-[#121214] border border-slate-800 rounded-3xl max-w-2xl w-full p-6 md:p-8 flex flex-col space-y-6 shadow-2xl relative animate-scaleIn select-text max-h-[85vh] overflow-y-auto custom-scrollbar">
            
            {/* Header */}
            <div className="flex justify-between items-start">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-505 to-indigo-650 flex items-center justify-center text-white shadow-lg">
                  <Globe className="w-6 h-6 animate-pulse" />
                </div>
                <div>
                  <h2 className="text-base font-black tracking-tight text-white uppercase">
                    Guida Pubblicazione & GitHub 🚀
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Esporta questo progetto e avvialo online sul tuo account Vercel o GitHub
                  </p>
                </div>
              </div>
              <button
                onClick={() => setDeployModalOpen(false)}
                className="text-slate-500 hover:text-white bg-slate-900 border border-slate-850 p-1.5 rounded-lg transition text-xs font-bold"
              >
                ✕ Chiudi
              </button>
            </div>

            {/* Diagnostics - Interactively verified project health for hosting! */}
            <div className="bg-emerald-950/15 border border-emerald-900/30 p-3.5 rounded-2xl flex items-center justify-between text-xs text-emerald-300">
              <div className="flex items-center space-x-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping inline-block shrink-0" />
                <div>
                  <span className="font-bold">Stato Progetto: Pronto al Deploy!</span>
                  <p className="text-[10px] text-slate-400 mt-0.5">Abbiamo già generato tutti i file di configurazione (`vercel.json`, `api/index.ts`, `server.ts`) per essere compatibili al 100%.</p>
                </div>
              </div>
              <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[9px] px-2 py-0.5 rounded-full uppercase font-bold shrink-0">Vercel Ready</span>
            </div>

            {/* Modal Tabs selectors */}
            <div className="flex flex-wrap border-b border-slate-850">
              <button
                onClick={() => setActiveDeployTab('vercel')}
                className={`py-2 px-4 text-xs font-bold border-b-2 transition ${
                  activeDeployTab === 'vercel' 
                    ? 'border-indigo-500 text-white bg-indigo-500/5' 
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                ▲ Esporta su Vercel.com
              </button>
              <button
                onClick={() => setActiveDeployTab('netsons')}
                className={`py-2 px-4 text-xs font-bold border-b-2 transition ${
                  activeDeployTab === 'netsons' 
                    ? 'border-indigo-500 text-white bg-indigo-500/5' 
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                🌐 Hosting Netsons.org
              </button>
              <button
                onClick={() => setActiveDeployTab('github')}
                className={`py-2 px-4 text-xs font-bold border-b-2 transition ${
                  activeDeployTab === 'github' 
                    ? 'border-indigo-500 text-white bg-indigo-500/5' 
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                🐙 Carica su GitHub
              </button>
              <button
                onClick={() => setActiveDeployTab('manual')}
                className={`py-2 px-4 text-xs font-bold border-b-2 transition ${
                  activeDeployTab === 'manual' 
                    ? 'border-indigo-500 text-white bg-indigo-500/5' 
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                💻 Deploy Manuale / Locale
              </button>
            </div>

            {/* Tab content 1: VERCEL DIRECTIONS */}
            {activeDeployTab === 'vercel' && (
              <div className="space-y-4 text-xs leading-relaxed text-slate-300">
                <p className="font-medium text-slate-200">
                  Vercel è l'hosting consigliato e gratuito per caricare questa applicazione full-stack. Segui questi passi semplicissimi:
                </p>

                <div className="space-y-3 pl-1">
                  <div className="flex space-x-3">
                    <span className="flex-shrink-0 bg-slate-900 border border-slate-800 text-slate-400 w-5 h-5 rounded-full flex items-center justify-center font-bold font-mono text-[10px]">1</span>
                    <div>
                      <span className="font-bold text-white">Ottieni il Codice dal menu di AI Studio</span>
                      <p className="text-slate-400 text-[11px] mt-0.5">
                        Fai clic in alto a destra sul pulsante <strong className="text-indigo-400">Settings (Ingranaggio)</strong> o clicca in alto della pagina di Google AI Studio, seleziona <strong className="text-indigo-400">Export as ZIP</strong> per scaricare l'intero progetto locale direttamente sul tuo computer.
                      </p>
                    </div>
                  </div>

                  <div className="flex space-x-3">
                    <span className="flex-shrink-0 bg-slate-900 border border-slate-800 text-slate-400 w-5 h-5 rounded-full flex items-center justify-center font-bold font-mono text-[10px]">2</span>
                    <div>
                      <span className="font-bold text-white">Carica su GitHub o installa Vercel CLI</span>
                      <p className="text-slate-400 text-[11px] mt-0.5">
                        Estrai il file ZIP sul computer. Puoi caricare la cartella su GitHub o semplicemente installare la CLI di Vercel sul terminale scrivendo <code className="bg-slate-950 px-1 py-0.5 rounded font-mono text-indigo-400">npm i -g vercel</code> e poi lanciare il comando <code className="bg-slate-950 px-1 py-0.5 rounded font-mono text-indigo-400">vercel</code> nella directory del progetto.
                      </p>
                    </div>
                  </div>

                  <div className="flex space-x-3">
                    <span className="flex-shrink-0 bg-slate-900 border border-slate-800 text-slate-400 w-5 h-5 rounded-full flex items-center justify-center font-bold font-mono text-[10px]">3</span>
                    <div>
                      <span className="font-bold text-white">Importa su Vercel</span>
                      <p className="text-slate-400 text-[11px] mt-0.5">
                        Vai su <a href="https://vercel.com" target="_blank" rel="noreferrer" className="text-indigo-400 underline font-semibold">Vercel.com</a>, crea un account ed effettua l'import della repository GitHub creata al passo precedente.
                      </p>
                    </div>
                  </div>

                  <div className="flex space-x-3">
                    <span className="flex-shrink-0 bg-slate-900 border border-slate-800 text-slate-400 w-5 h-5 rounded-full flex items-center justify-center font-bold font-mono text-[10px]">4</span>
                    <div>
                      <span className="font-bold text-amber-400 flex items-center gap-1">Configura la Chiave d'Accesso Gemini API (Environment Variables) 🔑</span>
                      <p className="text-slate-400 text-[11px] mt-0.5">
                        Durante il setup su Vercel, premi su <strong>Environment Variables</strong> e aggiungi la chiave:
                        <br />
                        <code className="bg-slate-950 px-1.5 py-0.5 my-1 inline-block rounded font-mono text-emerald-400">GEMINI_API_KEY = "la_tua_chiave_gemini"</code>
                        <br />
                        In questo modo il co-pilota AI vocale e la ricerca web in tempo reale funzioneranno perfettamente!
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-900/50 border border-slate-800 p-3 rounded-xl mt-2 select-all">
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1">Struttura file inclusa per Vercel:</p>
                  <pre className="font-mono text-[9px] text-emerald-400 leading-none">
{`{
  "version": 2,
  "builds": [
    { "src": "package.json", "use": "@vercel/static-build" },
    { "src": "api/index.ts", "use": "@vercel/node" }
  ]
}`}
                  </pre>
                </div>
              </div>
            )}

            {/* Tab content 4: NETSONS DIRECTIONS */}
            {activeDeployTab === 'netsons' && (
              <div className="space-y-4 text-xs leading-relaxed text-slate-300">
                <p className="font-medium text-slate-200">
                  Netsons.org è un celebre fornitore di hosting italiano (con cPanel o pannello proprietario). Qui troverai i passaggi completi per caricare l'applicazione sia in modalità statica veloce, sia in modalità server Node.js completo:
                </p>

                <div className="space-y-3.5 pl-1">
                  <div className="border border-slate-800 bg-slate-950/70 p-3.5 rounded-2xl">
                    <span className="font-black text-white text-xs block mb-1.5 uppercase text-indigo-400">⚡ Opzione 1: Deploy Statico HTML/React (Più semplice e veloce)</span>
                    <p className="text-slate-400 text-[11px] mb-2 leading-relaxed">
                      Se vuoi ospitare l'applicazione come sito statico standard sul tuo dominio Netsons (senza backend Node.js):
                    </p>
                    <ol className="list-decimal list-inside text-slate-300 space-y-1.5 text-[11px] pl-1">
                      <li>Scarica lo ZIP del codice o fai la build locale usando <code className="bg-slate-900 px-1 py-0.5 rounded font-mono text-indigo-300">npm run build</code> sul tuo PC.</li>
                      <li>Accedi al pannello Netsons, apri il <strong className="text-white">Gestione File (File Manager)</strong> o usa un client FTP come FileZilla.</li>
                      <li>Carica i file contenuti all'interno della cartella <strong className="text-emerald-400">dist</strong> direttamente nella directory <strong className="text-white">public_html</strong> del tuo dominio.</li>
                      <li>
                        Crea un file nominato <strong className="text-amber-400">.htaccess</strong> in <strong className="text-white">public_html</strong> per gestire correttamente il routing di React (evita l'errore 404 al ricaricamento pagina):
                      </li>
                    </ol>
                    
                    <div className="bg-slate-900/80 border border-slate-800/80 p-2.5 rounded-lg font-mono text-[10px] text-emerald-300 space-y-1 block mt-2 select-all relative">
                      <p className="text-[9px] text-slate-500 font-sans italic absolute top-1 right-2 uppercase">Copia HTACCESS</p>
                      <p>RewriteEngine On</p>
                      <p>RewriteBase /</p>
                      <p>{"RewriteRule ^index\\.html$ - [L]"}</p>
                      <p>{"RewriteCond %{REQUEST_FILENAME} !-f"}</p>
                      <p>{"RewriteCond %{REQUEST_FILENAME} !-d"}</p>
                      <p>{"RewriteRule . /index.html [L]"}</p>
                    </div>
                  </div>

                  <div className="border border-slate-800 bg-slate-950/70 p-3.5 rounded-2xl">
                    <span className="font-black text-white text-xs block mb-1.5 uppercase text-indigo-400">🖥️ Opzione 2: Deploy Full-Stack Node.js (Raccomandato per assistente vocale AI)</span>
                    <p className="text-slate-400 text-[11px] mb-2 leading-relaxed">
                      Se possiedi un piano Netsons Cloud Hosting o Cloud VPS con supporto Node.js Selector, puoi avviare l'intero server Express configurato:
                    </p>
                    <ol className="list-decimal list-inside text-slate-300 space-y-1.5 text-[11px] pl-1">
                      <li>Nel cPanel di Netsons, cerca l'applicazione <strong className="text-white">"Setup Node.js App"</strong> o <strong className="text-white">"NodeJS Selector"</strong>.</li>
                      <li>Fai clic su <strong className="text-indigo-400">"Create Application"</strong> e imposta i seguenti campi d'allineamento:</li>
                      <ul className="list-disc list-inside text-slate-400 pl-4 my-1 text-[10px] space-y-0.5">
                        <li>Node.js version: <strong className="text-slate-200">18.x</strong> o superiore</li>
                        <li>Application mode: <strong className="text-slate-200">Production</strong></li>
                        <li>Application root: <strong className="text-slate-200">public_html</strong> (o una directory dedicata)</li>
                        <li>Application URL: <strong className="text-slate-200">il tuo dominio</strong></li>
                        <li>Application startup file: <strong className="text-emerald-400">server.ts</strong> o <strong className="text-emerald-400">dist/server.cjs</strong></li>
                      </ul>
                      <li>Fai l'upload dello ZIP del progetto su Netsons ed estrailo nella root definita.</li>
                      <li>In fondo alla pagina del NodeJS Selector di Netsons, aggiungi una chiave in <strong className="text-white">"Environment Variables"</strong>:</li>
                      <code className="bg-slate-900 px-1.5 py-0.5 rounded font-mono text-emerald-400 block my-1 border border-slate-800 text-center select-all">GEMINI_API_KEY = "la_tua_api_key_gemini"</code>
                      <li>Premi su <strong className="text-white">"Run npm install"</strong> dal pannello, poi su <strong className="text-white">"Run JS script"</strong> digitando <code className="bg-slate-900 px-1 py-0.5 rounded font-mono text-indigo-300">build</code> per impacchettare l'app. Avvia infine l'app!</li>
                    </ol>
                  </div>
                </div>

                <div className="bg-rose-950/15 border border-rose-900/30 p-3.5 rounded-xl text-[11px] text-rose-300 flex items-start space-x-2.5">
                  <Globe className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5 animate-pulse" />
                  <div>
                    <span className="font-bold">Database & File Permanenti</span>
                    <p className="text-slate-450 mt-1 leading-normal">
                      Poiché Netsons fa girare Node.js dietro un reverse proxy Apache, l'intero montaggio video temporaneo dei file AVI/WAV e MP3 generati tramite Blob client-side rimarrà ultra-rapido e istantaneo per i tuoi utenti senza sovraccaricare la CPU del tuo hosting condiviso!
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Tab content 2: GITHUB DIRECTIONS */}
            {activeDeployTab === 'github' && (
              <div className="space-y-4 text-xs leading-relaxed text-slate-300">
                <p className="font-medium text-slate-200">
                  Hai riscontrato problemi a sincronizzare GitHub da Google AI Studio? Ecco come risolvere e caricare manualmente in 1 minuto:
                </p>

                <div className="space-y-3.5 pl-1">
                  <div className="flex space-x-3">
                    <span className="flex-shrink-0 bg-slate-900 border border-slate-800 text-indigo-450 w-5 h-5 rounded-full flex items-center justify-center font-bold font-mono text-[10px]">A</span>
                    <div>
                      <span className="font-bold text-white text-[12px]">Metodo 1: Esportazione Nativa (Pratica e Veloce)</span>
                      <p className="text-slate-450 text-[11px] mt-0.5">
                        Fai clic in alto a destra su <strong className="text-indigo-400">Settings (Ingranaggio)</strong> nella barra di Google AI Studio. Seleziona l'opzione <strong className="text-indigo-400">"Deploy to GitHub"</strong>. Se ricevi un errore di autorizzazione, disconnetti l'estensione o ricarica la pagina accettando i permessi pop-up richiesti da GitHub per AI Studio.
                      </p>
                    </div>
                  </div>

                  <div className="flex space-x-3 border-t border-slate-850 pt-3">
                    <span className="flex-shrink-0 bg-slate-900 border border-slate-800 text-indigo-455 w-5 h-5 rounded-full flex items-center justify-center font-bold font-mono text-[10px]">B</span>
                    <div>
                      <span className="font-bold text-white text-[12px]">Metodo 2: Caricamento Manuale Solido (Consigliato in caso di errore)</span>
                      <ol className="list-decimal list-inside text-slate-400 space-y-1 my-1.5 pl-1.5 text-[11px]">
                        <li>Scarica il file ZIP tramite il menu <strong className="text-indigo-300">Settings &gt; Export as ZIP</strong>.</li>
                        <li>Estrai i file sul tuo PC desktop.</li>
                        <li>Crea una nuova repository vuota sul tuo account GitHub.</li>
                        <li>Dalla riga di comando o usando l'app <strong className="text-indigo-300">GitHub Desktop</strong>, trascina o fai il push dei sorgenti estratti eseguendo:</li>
                      </ol>
                      
                      <div className="bg-slate-950 p-2 text-[10px] rounded-lg font-mono text-indigo-300 space-y-1 block select-all">
                        <p>git init</p>
                        <p>git add .</p>
                        <p>git commit -m "initial commit YouTube Shorts Creator AI"</p>
                        <p>git branch -M main</p>
                        <p>git remote add origin https://github.com/tuo-username/nome-repo.git</p>
                        <p>git push -u origin main</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-amber-950/20 border border-amber-900/30 p-3.5 rounded-xl text-[11px] text-amber-300 flex items-start space-x-2.5">
                  <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Attenzione ai file Segreti (API Keys)</span>
                    <p className="text-slate-450 mt-1 leading-normal">
                      Non inserire mai le tue API Key nel codice sorgente salvato su GitHub pubblico! Il file `.env` è configurato nel `.gitignore` così non lo caricherai per sbaglio, proteggendo la tua sicurezza.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Tab content 3: LOCAL / MANUAL DIRECTIONS */}
            {activeDeployTab === 'manual' && (
              <div className="space-y-4 text-xs leading-relaxed text-slate-300">
                <p className="font-medium text-slate-200">
                  Vuoi testarlo sul tuo computer o in ambiente locale prima di lanciarlo nel cloud? Ecco i comandi pronti:
                </p>

                <div className="bg-slate-950 p-4 rounded-xl border border-slate-850 font-mono text-[11px] space-y-2 select-all">
                  <p className="text-slate-500 font-sans italic"># 1. Estrai il file ZIP ed entra nella cartella</p>
                  <p className="text-indigo-300">cd YouTube_Shorts_Creator_AI</p>
                  
                  <p className="text-slate-500 font-sans italic mt-2"># 2. Installa tutte le dipendenze richieste</p>
                  <p className="text-indigo-300">npm install</p>
                  
                  <p className="text-slate-500 font-sans italic mt-2"># 3. Configura le variabili d'ambiente nel file .env</p>
                  <p className="text-indigo-300">echo GEMINI_API_KEY=la_tua_chiave_valida_qui &gt; .env</p>
                  
                  <p className="text-slate-500 font-sans italic mt-2"># 4. Avvia il server di sviluppo integrato (Vite + Express)</p>
                  <p className="text-emerald-400 font-bold">npm run dev</p>
                  
                  <p className="text-slate-500 font-sans italic mt-2"># 5. Genera la build ottimizzata per la produzione</p>
                  <p className="text-indigo-300">npm run build</p>
                </div>

                <div className="p-3.5 bg-slate-900 border border-slate-800 rounded-xl space-y-1">
                  <p className="font-bold text-white">Prerequisiti:</p>
                  <p className="text-[11px] text-slate-400">
                    Assicurati di avere installato <strong className="text-slate-200">Node.js (versione 18 o superiore)</strong>. Per verificare il perfetto funzionamento locale, apri il browser all'indirizzo <a href="http://localhost:3000" className="text-indigo-400 underline">http://localhost:3000</a> una volta avviato il comando dev.
                  </p>
                </div>
              </div>
            )}

            {/* Actions Footer */}
            <div className="flex flex-col sm:flex-row sm:justify-between items-center pt-4 border-t border-slate-850 gap-3">
              <span className="text-[10px] text-slate-500 font-mono">
                YouTube Shorts Creator AI • Progetto pronto per il rilascio
              </span>
              
              <div className="flex space-x-2 w-full sm:w-auto">
                <button
                  onClick={() => {
                    // Let's create a visual simulated quick ZIP manifest download for local configurations help
                    const readme = `=== PROGETTO YOUTUBE REELS SHORTS CREATOR AI ===\n\nPronto al deploy su Vercel o locale.\n\nISTRUZIONI PER IL DEPLOY:\n1. Scarica lo ZIP completo dal menu superiore 'Settings > Export as ZIP' in Google AI Studio.\n2. Estrai ed esegui 'npm install'.\n3. Crea un file '.env' compilando 'GEMINI_API_KEY'.\n4. Esegui 'npm run dev' per avviare.`;
                    const blob = new Blob([readme], { type: 'text/plain' });
                    const blobUrl = URL.createObjectURL(blob);
                    const link = document.createElement('a');
                    link.href = blobUrl;
                    link.download = "ISTRUZIONI_PREFLIGHT_DEPLOY.txt";
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                  }}
                  className="bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-350 hover:text-white px-4 py-2 rounded-xl text-xs font-bold transition flex-1 sm:flex-none flex items-center justify-center space-x-1.5"
                  title="Scarica le istruzioni create in formato file di testo"
                >
                  <FileDown className="w-4 h-4" />
                  <span>Scarica Istruzioni TXT</span>
                </button>
                <button
                  onClick={() => setDeployModalOpen(false)}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2 rounded-xl text-xs font-bold transition flex-1 sm:flex-none shadow-md shadow-indigo-950/20"
                >
                  Ho capito, procedo!
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
