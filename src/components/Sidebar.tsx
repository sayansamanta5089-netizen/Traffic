import React from "react";
import { ActiveTab, SimConfig } from "../types";
import { Sounds } from "./Sounds";

interface SidebarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  config: SimConfig;
  onConfigChange: (newConfig: Partial<SimConfig>) => void;
}

export default function Sidebar({ activeTab, onTabChange, config, onConfigChange }: SidebarProps) {
  const handleNav = (tab: ActiveTab) => {
    onTabChange(tab);
    if (!config.muteSounds) Sounds.playClick();
  };

  const toggleMute = () => {
    const newMute = !config.muteSounds;
    onConfigChange({ muteSounds: newMute });
    Sounds.setMute(newMute);
    if (!newMute) {
      // play immediate positive validation chime
      setTimeout(() => Sounds.playClick(), 50);
    }
  };

  return (
    <aside className="hidden md:flex fixed inset-y-0 left-0 z-40 w-80 flex-col py-stack-lg bg-surface-container-lowest/95 backdrop-blur-3xl border-r border-white/10 shadow-2xl">
      {/* Pilot Profile Metadata */}
      <div className="px-gutter-desktop mb-stack-lg flex items-center gap-stack-md border-b border-white/5 pb-6">
        <div className="w-12 h-12 rounded-lg bg-surface-container-high flex items-center justify-center border border-white/10 overflow-hidden relative group">
          <img 
            alt="Commander avatar" 
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuDDqRBZ4otteGzKHy_S6NMmPW0NzPp9fW8ww2NKceGIaTNR4vSYqzoHokdWnzocrkMy_2Irr4M0nn2Y_yxvcxJ6uvlzBwSw9GoIW5B9w2Yyy_PP8xVf9LYqfo692yIGIobX-othrZ60Iy1ToPm9ptG7PRcAxbPy-HRBfHArLlNbA6ETNyuXfTAA38SliyNYJD--9srXFKVLNDwnu7bztxPrL2uofUwzyI4iHNedTnp-QTUXlwU5uUOtP6p94txsnL1_vysm9XCyMlCC" 
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" 
          />
        </div>
        <div>
          <p className="font-label-caps text-label-caps text-primary tracking-widest">COMMANDER_01</p>
          <p className="text-on-surface-variant text-[11px] font-mono mt-0.5">Tier: Sandbox Expert</p>
        </div>
      </div>

      {/* Nav List matches screen 2 */}
      <nav className="flex-1 space-y-2 px-4">
        
        <button
          onClick={() => handleNav("HOME")}
          className={`w-full flex items-center px-4 py-3 rounded-xl transition-all cursor-pointer font-bold ${
            activeTab === "HOME"
              ? "bg-primary-container text-on-primary-fixed shadow-[0_0_12px_rgba(0,210,255,0.3)]"
              : "text-on-surface-variant hover:text-on-surface hover:bg-white/5"
          }`}
        >
          <span className="material-symbols-outlined mr-3">home</span>
          <span className="font-label-caps text-label-caps tracking-widest text-[11px]">HOME_PANEL</span>
        </button>

        <button
          onClick={() => handleNav("SIMULATE")}
          className={`w-full flex items-center px-4 py-3 rounded-xl transition-all cursor-pointer font-bold ${
            activeTab === "SIMULATE"
              ? "bg-primary-container text-on-primary-fixed shadow-[0_0_12px_rgba(0,210,255,0.3)]"
              : "text-on-surface-variant hover:text-on-surface hover:bg-white/5"
          }`}
        >
          <span className="material-symbols-outlined mr-3">map</span>
          <span className="font-label-caps text-label-caps tracking-widest text-[11px]">CITY_GRID_SIM</span>
        </button>

        <button
          onClick={() => handleNav("STATS")}
          className={`w-full flex items-center px-4 py-3 rounded-xl transition-all cursor-pointer font-bold ${
            activeTab === "STATS"
              ? "bg-primary-container text-on-primary-fixed shadow-[0_0_12px_rgba(0,210,255,0.3)]"
              : "text-on-surface-variant hover:text-on-surface hover:bg-white/5"
          }`}
        >
          <span className="material-symbols-outlined mr-3">monitoring</span>
          <span className="font-label-caps text-label-caps tracking-widest text-[11px]">STATS_ANALYTICS</span>
        </button>

        <button
          onClick={() => handleNav("MODES")}
          className={`w-full flex items-center px-4 py-3 rounded-xl transition-all cursor-pointer font-bold ${
            activeTab === "MODES"
              ? "bg-primary-container text-on-primary-fixed shadow-[0_0_12px_rgba(0,210,255,0.3)]"
              : "text-on-surface-variant hover:text-on-surface hover:bg-white/5"
          }`}
        >
          <span className="material-symbols-outlined mr-3">layers</span>
          <span className="font-label-caps text-label-caps tracking-widest text-[11px]">AI_ADVISOR_LOG</span>
        </button>

        <button
          onClick={() => handleNav("LEADERBOARD")}
          className={`w-full flex items-center px-4 py-3 rounded-xl transition-all cursor-pointer font-bold ${
            activeTab === "LEADERBOARD"
              ? "bg-primary-container text-on-primary-fixed shadow-[0_0_12px_rgba(0,210,255,0.3)]"
              : "text-on-surface-variant hover:text-on-surface hover:bg-white/5"
          }`}
        >
          <span className="material-symbols-outlined mr-3">emoji_events</span>
          <span className="font-label-caps text-label-caps tracking-widest text-[11px]">LEADERBOARD_HIST</span>
        </button>
      </nav>

      {/* sound controls bottom section */}
      <div className="mt-auto px-gutter-desktop border-t border-white/5 pt-6 space-y-4">
        
        {/* Mute speaker */}
        <div className="flex items-center justify-between bg-surface-container-low p-2.5 rounded-lg border border-white/5">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-outline">
              {config.muteSounds ? "volume_off" : "volume_up"}
            </span>
            <span className="text-[10px] font-label-caps font-mono text-outline">INTERFACE AUDIO</span>
          </div>
          
          <button 
            type="button"
            onClick={toggleMute}
            className="bg-white/5 hover:bg-white/10 px-2 py-1 rounded text-[10px] font-bold font-mono tracking-widest text-primary cursor-pointer border border-white/5"
          >
            {config.muteSounds ? "UNMUTE" : "MUTED"}
          </button>
        </div>

        <div className="flex justify-between items-center text-[10px] text-outline opacity-40 font-mono">
          <span>PORT INGRESS: #3000</span>
          <span>STATUS: STABLE</span>
        </div>
      </div>
    </aside>
  );
}
