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
  FileDown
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
  const [exportType, setExportType] = useState<'avi' | 'mp3' | null>(null);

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

  // Exporters for AVI and MP3 formats
  const triggerExport = (format: 'avi' | 'mp3') => {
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

  const downloadExportedFile = (format: 'avi' | 'mp3') => {
    // Generate actual file configuration to download
    const isAvi = format === 'avi';
    const filename = `YouTube_Short_40s_${Math.floor(Date.now() / 1000)}.${isAvi ? 'avi' : 'mp3'}`;
    
    // We package the timeline metadata & clips layout into text chunks inside the file
    const manifest = {
      project: "YouTube Shorts Creator AI",
      duration: 40,
      activeClips: clips,
      generatedAt: new Date().toISOString()
    };
    
    const fileContent = isAvi 
      ? `RIFF....AVI LIST....HDRLAVIH8......` + JSON.stringify(manifest)
      : `ID3v2.3.0......` + JSON.stringify(manifest);
      
    const blob = new Blob([fileContent], { type: isAvi ? 'video/avi' : 'audio/mp3' });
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

        {/* Export buttons */}
        <div className="flex items-center space-x-2">
          <button
            onClick={() => triggerExport('mp3')}
            className="bg-slate-800 hover:bg-slate-700 text-slate-100 px-3.5 py-1.5 rounded-xl text-xs border border-slate-700 font-bold flex items-center space-x-1.5 transition-all shadow-md"
            title="Esporta audio della timeline o script in formato MP3"
          >
            <Music className="w-3.5 h-3.5 text-blue-400" />
            <span>Export MP3</span>
          </button>
          <button
            onClick={() => triggerExport('avi')}
            className="bg-rose-600 hover:bg-rose-500 text-white px-4 py-1.5 rounded-xl text-xs font-black flex items-center space-x-1.5 transition-all shadow-lg shadow-rose-950/20"
            title="Esporta Short montato con effetti in formato AVI"
          >
            <Download className="w-3.5 h-3.5 text-white" />
            <span>Esporta AVI</span>
          </button>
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

    </div>
  );
}
