import React, { useRef } from 'react';
import { TimelineClip } from '../types';
import { Play, Pause, Trash2, Clock, Calendar, Plus, ChevronRight, Scissors } from 'lucide-react';

interface TimelineProps {
  clips: TimelineClip[];
  currentTime: number;
  isPlaying: boolean;
  selectedClipId: string | null;
  onClipSelect: (id: string | null) => void;
  onClipUpdate: (clip: TimelineClip) => void;
  onClipDelete: (id: string) => void;
  onSeek: (time: number) => void;
  onTogglePlay: () => void;
  onAddTextClip: () => void;
}

export const Timeline: React.FC<TimelineProps> = ({
  clips,
  currentTime,
  isPlaying,
  selectedClipId,
  onClipSelect,
  onClipUpdate,
  onClipDelete,
  onSeek,
  onTogglePlay,
  onAddTextClip
}) => {
  const timelineRef = useRef<HTMLDivElement>(null);
  const MAX_DURATION = 40; // 40 seconds limit

  // Handle seeking by clicking on the timeline track header
  const handleTimelineClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!timelineRef.current) return;
    const rect = timelineRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const percentage = Math.max(0, Math.min(1, clickX / rect.width));
    onSeek(percentage * MAX_DURATION);
  };

  const tracks = [
    { type: 'effect', label: '🎬 EFFETTI', color: 'bg-emerald-500/20 border-emerald-500/80 text-emerald-300' },
    { type: 'sticker', label: '⭐ ADESIVI / IMG', color: 'bg-amber-500/20 border-amber-500/80 text-amber-300' },
    { type: 'text', label: '✍️ TESTI', color: 'bg-indigo-500/20 border-indigo-500/80 text-indigo-300' },
    { type: 'audio', label: '🎵 AUDIO', color: 'bg-blue-500/20 border-blue-500/80 text-blue-300' }
  ];

  // Group clips by matching our track criteria
  const getClipsForTrack = (trackType: string) => {
    return clips.filter(c => {
      if (trackType === 'sticker') {
        return c.type === 'sticker' || c.type === 'image';
      }
      return c.type === trackType;
    });
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col space-y-4 shadow-xl">
      {/* Controls Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-3">
        <div className="flex items-center space-x-3">
          <button
            onClick={onTogglePlay}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition shadow-md ${
              isPlaying ? 'bg-indigo-600 hover:bg-indigo-500' : 'bg-rose-600 hover:bg-rose-500'
            } text-white`}
          >
            {isPlaying ? <Pause className="w-5 h-5 fill-white" /> : <Play className="w-5 h-5 fill-white ml-0.5" />}
          </button>
          <div className="text-left font-mono">
            <span className="text-xl font-bold text-white">
              {currentTime.toFixed(1)}s
            </span>
            <span className="text-slate-500"> / {MAX_DURATION}s</span>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={onAddTextClip}
            className="flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow transition"
          >
            <Plus className="w-4 h-4" />
            <span>Nuovo Testo</span>
          </button>
        </div>
      </div>

      {/* Main Timeline Grid */}
      <div className="relative">
        {/* Rulers representing seconds 0s to 40s */}
        <div 
          onClick={handleTimelineClick} 
          className="relative h-8 bg-slate-950 border border-slate-800 rounded-xl cursor-ew-resize select-none overflow-hidden"
          ref={timelineRef}
        >
          {Array.from({ length: 9 }).map((_, i) => {
            const time = i * 5;
            const leftPercentage = (time / MAX_DURATION) * 100;
            return (
              <div
                key={i}
                className="absolute top-0 bottom-0 border-l border-slate-800 flex flex-col justify-between pl-1 pt-1"
                style={{ left: `${leftPercentage}%` }}
              >
                <span className="text-[9px] font-mono text-slate-500 font-bold">{time}s</span>
                <div className="w-full h-1.5 bg-slate-800/20"></div>
              </div>
            );
          })}

          {/* Current Playback Seek Indicator */}
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-rose-500 shadow-lg pointer-events-none z-10 transition-all duration-75"
            style={{ left: `${(currentTime / MAX_DURATION) * 100}%` }}
          >
            <div className="absolute top-0 -translate-x-1/2 w-3 h-3 bg-rose-500 rounded-full border border-white"></div>
          </div>
        </div>

        {/* Tracks Grid */}
        <div className="mt-3 space-y-2">
          {tracks.map((track) => {
            const trackClips = getClipsForTrack(track.type);
            return (
              <div key={track.type} className="flex space-x-2 items-center">
                {/* Track Label */}
                <div className="w-24 text-[10px] bg-slate-950/80 px-2 py-3 border border-slate-800 rounded-lg text-slate-400 font-bold overflow-hidden text-ellipsis whitespace-nowrap">
                  {track.label}
                </div>

                {/* Track Lane */}
                <div className="flex-1 h-12 bg-slate-950/40 rounded-xl border border-slate-800/40 relative overflow-hidden">
                  {trackClips.map((clip) => {
                    const left = (clip.startTime / MAX_DURATION) * 100;
                    const width = (clip.duration / MAX_DURATION) * 100;
                    const isSelected = selectedClipId === clip.id;

                    const labelText = clip.type === 'text' 
                      ? `"${clip.content}"` 
                      : clip.type === 'sticker' 
                        ? `Sticker: ${clip.content}` 
                        : clip.type === 'image' 
                          ? `Foto: ${clip.name || 'Personal'}` 
                          : clip.type === 'audio' 
                            ? `Audio: ${clip.name || 'Voice/Sound'}` 
                            : `Effetto: ${clip.content}`;

                    return (
                      <div
                        key={clip.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          onClipSelect(isSelected ? null : clip.id);
                        }}
                        className={`absolute top-1 bottom-1 rounded-lg border px-2 py-1 flex items-center justify-between cursor-pointer select-none transition-all ${
                          track.color
                        } ${
                          isSelected ? 'ring-2 ring-indigo-500 bg-indigo-650/40 border-indigo-400 font-semibold' : 'hover:bg-slate-800/80'
                        } overflow-hidden text-xs truncate`}
                        style={{
                          left: `${left}%`,
                          width: `${width}%`,
                          minWidth: '40px'
                        }}
                      >
                        <span className="truncate pr-1 text-[10px] font-medium">{labelText}</span>
                        {isSelected && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onClipDelete(clip.id);
                            }}
                            className="p-0.5 hover:bg-slate-700 rounded text-rose-400 ml-1 flex-shrink-0"
                            title="Elimina"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Track Selection Property Editor Panel is loaded directly beside the timeline, helping user coordinate adjustments dynamically */}
      {selectedClipId && (
        <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 text-left text-xs animate-fadeIn">
          {(() => {
            const clip = clips.find(c => c.id === selectedClipId);
            if (!clip) return null;
            return (
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-slate-850 pb-2">
                  <span className="font-bold text-slate-300">Modifica Elemento ({clip.type.toUpperCase()})</span>
                  <button 
                    onClick={() => onClipSelect(null)}
                    className="text-[10px] bg-slate-800 hover:bg-slate-700 px-2 py-0.5 rounded text-slate-400"
                  >
                    Chiudi
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 font-semibold mb-1">Avvio (Secondi)</label>
                    <div className="flex items-center space-x-1">
                      <input
                        type="number"
                        min="0"
                        max={MAX_DURATION}
                        step="0.5"
                        value={clip.startTime}
                        onChange={(e) => {
                          const val = Math.max(0, Math.min(MAX_DURATION, parseFloat(e.target.value) || 0));
                          // ensure duration does not push past 40
                          const safeDuration = Math.min(clip.duration, MAX_DURATION - val);
                          onClipUpdate({ ...clip, startTime: val, duration: safeDuration });
                        }}
                        className="bg-slate-900 border border-slate-800 rounded px-2 py-1 text-white w-full text-right"
                      />
                      <span className="text-slate-500">s</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-400 font-semibold mb-1">Durata (Secondi)</label>
                    <div className="flex items-center space-x-1">
                      <input
                        type="number"
                        min="1"
                        max={MAX_DURATION - clip.startTime}
                        step="0.5"
                        value={clip.duration}
                        onChange={(e) => {
                          const val = Math.max(1, Math.min(MAX_DURATION - clip.startTime, parseFloat(e.target.value) || 1));
                          onClipUpdate({ ...clip, duration: val });
                        }}
                        className="bg-slate-900 border border-slate-800 rounded px-2 py-1 text-white w-full text-right"
                      />
                      <span className="text-slate-500">s</span>
                    </div>
                  </div>
                </div>

                {clip.type === 'text' && (
                  <div className="space-y-2">
                    <div>
                      <label className="block text-slate-400 font-semibold mb-1">Testo della Clip</label>
                      <input
                        type="text"
                        value={clip.content}
                        onChange={(e) => onClipUpdate({ ...clip, content: e.target.value })}
                        className="bg-slate-900 border border-slate-800 rounded px-2 py-1 text-white w-full"
                      />
                    </div>
                    
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[10px] text-slate-500 font-semibold">Colore</label>
                        <input
                          type="color"
                          value={clip.style.color || '#ffffff'}
                          onChange={(e) => onClipUpdate({
                            ...clip,
                            style: { ...clip.style, color: e.target.value }
                          })}
                          className="w-full h-8 bg-slate-900 border border-slate-800 rounded p-0.5 cursor-pointer"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] text-slate-500 font-semibold">Font Dim. (px)</label>
                        <input
                          type="number"
                          value={clip.style.fontSize || 24}
                          onChange={(e) => onClipUpdate({
                            ...clip,
                            style: { ...clip.style, fontSize: parseInt(e.target.value) || 20 }
                          })}
                          className="w-full h-8 bg-slate-900 border border-slate-800 rounded px-1.5 text-center text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] text-slate-500 font-semibold">T. Transizioni</label>
                        <select
                          value={clip.style.transitionIn || 'zoom'}
                          onChange={(e) => onClipUpdate({
                            ...clip,
                            style: { ...clip.style, transitionIn: e.target.value as any }
                          })}
                          className="w-full h-8 bg-slate-900 border border-slate-800 rounded px-1 text-slate-300"
                        >
                          <option value="none">Nessuna</option>
                          <option value="fade">Dissolvenza</option>
                          <option value="slide">Scorrimento</option>
                          <option value="zoom">Zoom</option>
                          <option value="spin">Rotazione</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {clip.type === 'sticker' && (
                  <div>
                    <label className="block text-slate-400 font-semibold mb-1">Dimensione e Zoom</label>
                    <input
                      type="range"
                      min="0.5"
                      max="3.0"
                      step="0.1"
                      value={clip.scale}
                      onChange={(e) => onClipUpdate({ ...clip, scale: parseFloat(e.target.value) })}
                      className="w-full bg-slate-800 h-1.5 rounded-lg appearance-none cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-slate-500 mt-1 font-mono">
                      <span>Piccolo (0.5x)</span>
                      <span>Default (1x)</span>
                      <span>Grande (3.0x)</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
};
