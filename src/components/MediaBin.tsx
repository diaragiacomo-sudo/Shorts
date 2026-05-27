import React, { useRef, useState } from 'react';
import { Upload, Image as ImageIcon, Music, FileText, Plus, Sparkles, Sliders, Play, Trash2 } from 'lucide-react';
import { UploadedAsset, TimelineClip } from '../types';

interface MediaBinProps {
  uploadedAssets: UploadedAsset[];
  onUpload: (asset: UploadedAsset) => void;
  onDeleteAsset: (id: string) => void;
  onAddClipToTimeline: (type: 'text' | 'image' | 'sticker' | 'audio' | 'effect', content: string, name?: string) => void;
}

export const PRESET_STICKERS = [
  { id: 'subscribe', label: '🔴 ISCRIVITI', emoji: '🔔' },
  { id: 'fire', label: '🔥 TRENDING', emoji: '🔥' },
  { id: 'laughs', label: '😂 LOL EMOJI', emoji: '😂' },
  { id: 'youtube', label: '📹 SHORTS LOGO', emoji: '⚡' },
  { id: 'trending', label: '⭐ POPOLARE', emoji: '⭐' },
  { id: 'cool', label: '😎 COOL GUY', emoji: '😎' }
];

export const PRESET_EFFECTS = [
  { id: 'none', label: 'Nessun Effetto', desc: 'Video standard' },
  { id: 'vintage', label: 'Vintage Retro', desc: 'Colori caldi anni 70' },
  { id: 'vhs', label: '1990 VHS', desc: 'Linee di tracking e glitch' },
  { id: 'glitch', label: 'Glitch Cyberpunk', desc: 'Sfarfallio dinamico' },
  { id: 'noir', label: 'Noir Cinema', desc: 'Elegante bianco e nero' },
  { id: 'neon', label: 'Neon Glow', desc: 'Contorni luminosi futuristici' }
];

export const MediaBin: React.FC<MediaBinProps> = ({
  uploadedAssets,
  onUpload,
  onDeleteAsset,
  onAddClipToTimeline
}) => {
  const [activeTab, setActiveTab] = useState<'uploads' | 'presets' | 'effects'>('uploads');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      Array.from(e.target.files).forEach((file: any) => {
        processFile(file);
      });
    }
  };

  const processFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const url = event.target?.result as string;
      const sizeMB = (file.size / (1024 * 1024)).toFixed(2) + ' MB';
      
      let type: 'image' | 'audio' | 'document' | 'other' = 'other';
      if (file.type.startsWith('image/')) type = 'image';
      else if (file.type.startsWith('audio/')) type = 'audio';
      else if (file.type.startsWith('text/') || file.type.includes('pdf') || file.type.includes('msword') || file.type.includes('officedocument')) {
        type = 'document';
      }

      onUpload({
        id: Math.random().toString(36).substr(2, 9),
        name: file.name,
        type,
        url,
        size: sizeMB,
        rawType: file.type
      });
    };
    reader.readAsDataURL(file);
  };

  // Drag and drop handlers
  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(true);
  };

  const onDragLeave = () => {
    setDragging(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files) {
      Array.from(e.dataTransfer.files).forEach((file: any) => {
        processFile(file);
      });
    }
  };

  const getAssetIcon = (type: string) => {
    switch (type) {
      case 'image':
        return <ImageIcon className="w-5 h-5 text-emerald-400" />;
      case 'audio':
        return <Music className="w-5 h-5 text-blue-400" />;
      default:
        return <FileText className="w-5 h-5 text-amber-400" />;
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col h-full shadow-lg">
      <div className="flex space-x-2 border-b border-slate-800 pb-3 mb-3">
        <button
          onClick={() => setActiveTab('uploads')}
          className={`flex items-center space-x-1 px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 ${
            activeTab === 'uploads' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Upload className="w-4 h-4" />
          <span>Uploads</span>
        </button>
        <button
          onClick={() => setActiveTab('presets')}
          className={`flex items-center space-x-1 px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 ${
            activeTab === 'presets' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>Sticker Presets</span>
        </button>
        <button
          onClick={() => setActiveTab('effects')}
          className={`flex items-center space-x-1 px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 ${
            activeTab === 'effects' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>Effetti</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto max-h-[380px] custom-scrollbar">
        {activeTab === 'uploads' && (
          <div className="space-y-4">
            {/* Drag and Drop uploader */}
            <div
              onDragOver={onDragOver}
              onDragLeave={onDragLeave}
              onDrop={onDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all duration-200 ${
                dragging
                  ? 'border-indigo-500 bg-indigo-950/20'
                  : 'border-slate-800 hover:border-slate-700 bg-slate-950/40'
              }`}
            >
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                className="hidden"
                multiple
                accept="*/*"
              />
              <Upload className="w-8 h-8 mx-auto mb-2 text-indigo-400" />
              <p className="text-sm font-medium text-slate-300">Trascina o Clicca per Caricare</p>
              <p className="text-xs text-slate-500 mt-1">Immagini, Audio, PDF, Docx e qualsiasi file</p>
            </div>

            {/* Asset lists */}
            {uploadedAssets.length === 0 ? (
              <p className="text-center text-xs text-slate-500 py-6">Nessun file caricato. Trascina i tuoi file qui per usarli nel reel.</p>
            ) : (
              <div className="space-y-2">
                <p className="text-xs text-slate-400 px-1 font-semibold">Tutti i Documenti e File ({uploadedAssets.length})</p>
                {uploadedAssets.map((asset) => (
                  <div
                    key={asset.id}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950/50 border border-slate-800/80 hover:border-slate-700 transition"
                  >
                    <div className="flex items-center space-x-3 overflow-hidden pr-2">
                      <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 flex-shrink-0">
                        {getAssetIcon(asset.type)}
                      </div>
                      <div className="text-left overflow-hidden">
                        <p className="text-xs font-semibold text-slate-200 truncate" title={asset.name}>
                          {asset.name}
                        </p>
                        <p className="text-[10px] text-slate-500">
                          {asset.type.toUpperCase()} • {asset.size}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-1.5 flex-shrink-0">
                      {/* Only allow adding to timeline if it's image or audio */}
                      {(asset.type === 'image' || asset.type === 'audio') ? (
                        <button
                          onClick={() => onAddClipToTimeline(asset.type as any, asset.url, asset.name)}
                          className="p-1 px-2 rounded bg-indigo-600 hover:bg-indigo-500 text-[11px] font-semibold text-white flex items-center space-x-0.5 shadow-sm transition"
                          title="Aggiungi alla Timeline"
                        >
                          <Plus className="w-3 h-3" />
                          <span>+</span>
                        </button>
                      ) : (
                        <span className="text-[10px] bg-slate-800 px-1.5 py-0.5 rounded text-slate-400" title="Solo i formati media possono essere inseriti nella timeline direttamente">
                          File Doc
                        </span>
                      )}
                      <button
                        onClick={() => onDeleteAsset(asset.id)}
                        className="p-1.5 hover:bg-rose-950/30 text-slate-500 hover:text-rose-400 rounded transition"
                        title="Rimuovi"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'presets' && (
          <div className="grid grid-cols-2 gap-2">
            {PRESET_STICKERS.map((sticker) => (
              <button
                key={sticker.id}
                onClick={() => onAddClipToTimeline('sticker', sticker.id, sticker.label)}
                className="flex flex-col items-center justify-center p-3 rounded-xl bg-slate-950/60 border border-slate-800 hover:border-indigo-500/50 hover:bg-slate-950 transition-all text-center"
              >
                <span className="text-2xl mb-1">{sticker.emoji}</span>
                <span className="text-[10px] font-bold text-slate-300 truncate w-full">{sticker.label}</span>
                <span className="text-[9px] text-indigo-400 mt-1 flex items-center space-x-0.5 font-medium">
                  <Plus className="w-3 h-3" />
                  <span>Aggiungi</span>
                </span>
              </button>
            ))}
          </div>
        )}

        {activeTab === 'effects' && (
          <div className="space-y-2">
            {PRESET_EFFECTS.map((effect) => (
              <div
                key={effect.id}
                onClick={() => onAddClipToTimeline('effect', effect.id)}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-950/60 border border-slate-800 hover:border-indigo-500/50 hover:bg-indigo-950/30 transition cursor-pointer text-left"
              >
                <div>
                  <h4 className="text-xs font-bold text-white">{effect.label}</h4>
                  <p className="text-[10px] text-slate-500">{effect.desc}</p>
                </div>
                <div className="flex items-center justify-center p-1.5 rounded-full bg-indigo-950 border border-indigo-900/40 text-indigo-400">
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
