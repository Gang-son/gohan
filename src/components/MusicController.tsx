import React, { useState } from "react";
import { Music, Volume2, VolumeX } from "lucide-react";

interface MusicControllerProps {
  isPlaying: boolean;
  isDucked: boolean;
  volume: number;
  hasCustomTrack: boolean;
  onToggle: () => void;
  onVolumeChange: (val: number) => void;
}

export const MusicController: React.FC<MusicControllerProps> = ({
  isPlaying,
  isDucked,
  volume,
  hasCustomTrack,
  onToggle,
  onVolumeChange,
}) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      className="fixed top-3 right-3 sm:top-5 sm:right-5 z-50 flex items-center gap-2"
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => setExpanded(false)}
    >
      <div className="glass-dream rounded-full px-2.5 py-1.5 flex items-center gap-2 text-white shadow-lg transition-all duration-300">
        <button
          type="button"
          onClick={onToggle}
          className="flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-semibold tracking-wide hover:bg-white/15 transition-colors"
          aria-label={isPlaying ? "Turn background music off" : "Turn background music on"}
          title={
            hasCustomTrack
              ? "Custom romantic background track"
              : "Soft romantic melody placeholder"
          }
        >
          {isPlaying && !isDucked ? (
            <span className="relative flex h-4 w-4 items-center justify-center">
              <span className="absolute inline-flex h-full w-full rounded-full bg-pink-300/60 animate-ping" />
              <Music className="relative h-3.5 w-3.5 text-pink-100" />
            </span>
          ) : isDucked && isPlaying ? (
            <Volume2 className="h-3.5 w-3.5 text-amber-200 opacity-80" />
          ) : (
            <VolumeX className="h-3.5 w-3.5 text-white/75" />
          )}
          <span className="hidden sm:inline">
            {isDucked && isPlaying
              ? "Paused for media"
              : isPlaying
              ? "Music ON"
              : "Music OFF"}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          className="sm:hidden p-1 rounded-full hover:bg-white/15 text-white/85"
          aria-label="Adjust music volume"
        >
          <Volume2 className="h-3.5 w-3.5" />
        </button>

        {expanded && (
          <div className="flex items-center gap-2 pr-1.5">
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={volume}
              onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
              className="dream-slider w-20 sm:w-24"
              aria-label="Background music volume"
            />
          </div>
        )}
      </div>
    </div>
  );
};
