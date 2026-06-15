import React, { useState, useEffect } from "react";
import { GameSubMode } from "../types";
import { Sounds } from "./Sounds";

interface HomeProps {
  onStartSimulation: (subMode: GameSubMode) => void;
  onViewStats: () => void;
  onViewLeaderboard: () => void;
}

export default function Home({ onStartSimulation, onViewStats, onViewLeaderboard }: HomeProps) {
  const [currTime, setCurrTime] = useState("");
  const [statusPulse, setStatusPulse] = useState(true);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrTime(now.toTimeString().split(" ")[0]);
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleLaunch = (mode: GameSubMode) => {
    Sounds.playClick();
    onStartSimulation(mode);
  };

  return (
    <div className="relative min-h-[800px] h-full flex flex-col justify-between p-gutter-desktop z-10 text-on-surface">
      {/* HUD Bar */}
      <div className="flex justify-between items-start w-full">
        <div className="flex items-center gap-3">
          <span className="material-symbols-outlined text-primary-container animate-pulse">grid_view</span>
          <span className="font-label-caps text-label-caps tracking-widest text-primary-container">
            TRAFFIC_OPS_v1.0
          </span>
        </div>
        
        <div className="flex flex-col items-end gap-1">
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full bg-secondary-fixed shadow-[0_0_8px_#2ae500] ${statusPulse ? "animate-ping" : ""}`} />
            <span className="font-label-caps text-label-caps text-secondary-fixed">
              System Status: Online
            </span>
          </div>
          <span className="font-label-caps text-[10px] text-outline opacity-50">NODE_72B_SIM_GRID</span>
          <span className="font-data-display text-data-display text-primary-container mt-1">{currTime}</span>
        </div>
      </div>

      {/* Hero Header */}
      <div className="max-w-4xl space-y-stack-md mt-16 md:mt-24">
        <p className="font-label-caps text-label-caps text-primary-container tracking-[0.2em] uppercase">
          Advanced Urban Infrastructure Sim
        </p>
        <h1 className="font-headline-lg text-4xl md:text-6xl font-black text-on-surface leading-none tracking-tight">
          INTELLIGENT
          <br />
          <span className="text-primary-container drop-shadow-[0_0_12px_rgba(0,210,255,0.6)]">
            GRID MANAGEMENT
          </span>
        </h1>
        <p className="font-body-lg text-body-lg text-on-surface-variant max-w-xl leading-relaxed">
          Master the pulse of the city. Optimize complex traffic patterns, write AI-routing protocols,
          and manage dynamic signal timings in real-time to eliminate gridlocks around dense metropolitan hubs.
        </p>

        {/* Action Triggers */}
        <div className="flex flex-col sm:flex-row gap-stack-md pt-stack-md">
          <button 
            onClick={() => handleLaunch(GameSubMode.SANDBOX)}
            className="group relative bg-primary-container text-on-primary-fixed hover:bg-white border border-primary-container/30 px-10 py-5 font-label-caps text-label-caps font-bold transition-all duration-300 transform active:scale-95 flex items-center justify-center gap-3 shadow-[0_0_20px_rgba(0,210,255,0.4)] hover:shadow-[0_0_35px_rgba(0,210,255,0.8)] cursor-pointer"
          >
            START SIMULATION
            <span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">
              play_arrow
            </span>
          </button>
          
          <button 
            onClick={() => handleLaunch(GameSubMode.CAREER)}
            className="group bg-surface-container/50 hover:bg-surface-container-high border border-primary/20 hover:border-primary-container px-10 py-5 font-label-caps text-label-caps text-primary flex items-center justify-center gap-3 backdrop-blur-md transition-all active:scale-95 cursor-pointer"
          >
            CAREER MODE
            <span className="material-symbols-outlined opacity-60 group-hover:rotate-45 transition-transform duration-500">
              account_tree
            </span>
          </button>
        </div>

        {/* Sub Links */}
        <div className="flex flex-wrap gap-stack-lg pt-stack-md text-xs">
          <button 
            onClick={onViewLeaderboard}
            className="flex items-center gap-2 group text-outline hover:text-on-surface transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-outline group-hover:text-primary-container transition-colors">
              emoji_events
            </span>
            <span className="font-label-caps text-label-caps text-outline group-hover:text-on-surface transition-colors">
              LEADERBOARD
            </span>
          </button>
          
          <button 
            onClick={onViewStats}
            className="flex items-center gap-2 group text-outline hover:text-on-surface transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-outline group-hover:text-primary-container transition-colors">
              monitoring
            </span>
            <span className="font-label-caps text-label-caps text-outline group-hover:text-on-surface transition-colors">
              ANALYTICS & STATS
            </span>
          </button>
        </div>
      </div>

      {/* Bottom Side Info Cards */}
      <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-stack-md mt-16 md:mt-24">
        {/* Sandbox */}
        <div 
          onClick={() => handleLaunch(GameSubMode.SANDBOX)}
          className="bg-surface-container-lowest/70 backdrop-blur-md rounded-xl p-stack-md border border-white/5 hover:border-primary-container/40 transition-all cursor-pointer group"
        >
          <div className="flex justify-between items-center mb-stack-sm">
            <span className="font-label-caps text-[10px] text-outline">CREATIVE SANDBOX</span>
            <span className="material-symbols-outlined text-xs text-primary-container group-hover:translate-x-1 duration-150">arrow_forward</span>
          </div>
          <span className="font-headline-sm text-headline-sm block mb-1 group-hover:text-primary-container transition-colors">Sandbox Mode</span>
          <p className="text-[12px] text-on-surface-variant leading-relaxed">No budgets, infinite grids. Build complex roads, roundabouts, and traffic light placements.</p>
        </div>

        {/* Challenges */}
        <div 
          onClick={() => handleLaunch(GameSubMode.CHALLENGE_RUSH)}
          className="bg-surface-container-lowest/70 backdrop-blur-md rounded-xl p-stack-md border border-white/5 hover:border-tertiary-container/40 transition-all cursor-pointer group"
        >
          <div className="flex justify-between items-center mb-stack-sm">
            <span className="font-label-caps text-[10px] text-outline">MISSION CONTROL</span>
            <span className="text-tertiary text-xs bg-tertiary-container/10 px-1.5 py-0.5 rounded">NEW</span>
          </div>
          <span className="font-headline-sm text-headline-sm block mb-1 group-hover:text-tertiary transition-colors">Challenge Scenarios</span>
          <p className="text-[12px] text-on-surface-variant leading-relaxed">Rush hour, emergency dispatches, rainy pileups, and heavy truck bottlenecks.</p>
        </div>

        {/* Global stats info */}
        <div className="bg-surface-container-lowest/70 backdrop-blur-md rounded-xl p-stack-md border border-white/5 border-l-2 border-l-secondary-fixed flex flex-col justify-between">
          <div>
            <span className="font-label-caps text-[10px] text-outline block mb-1">SYSTEM EFFICIENCY</span>
            <div className="flex justify-between items-end">
              <span className="font-data-display text-2xl text-secondary-fixed">94.2%</span>
              <span className="text-[10px] text-secondary font-bold font-label-caps">OPTIMAL FLOW</span>
            </div>
          </div>
          <div className="w-full bg-white/5 h-1 relative overflow-hidden mt-2">
            <div className="absolute inset-y-0 left-0 bg-secondary-fixed w-[94%]" />
          </div>
        </div>
      </div>
    </div>
  );
}
