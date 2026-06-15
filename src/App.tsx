import React, { useState, useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ActiveTab, SimConfig, SimStats, GameSubMode, DynamicEvent, Achievement } from "./types";
import { TrafficEngine } from "./trafficEngine";
import Home from "./components/Home";
import Sidebar from "./components/Sidebar";
import StatsDashboard from "./components/StatsDashboard";
import SimulationCanvas from "./components/SimulationCanvas";
import AIAdvisor from "./components/AIAdvisor";
import Leaderboard from "./components/Leaderboard";
import { Sounds } from "./components/Sounds";

const initialConfig: SimConfig = {
  spawnRate: 0.15,
  speedMultiplier: 1,
  aiControllerEnabled: true,
  densityLevel: "MEDIUM",
  activeEvent: DynamicEvent.NONE,
  eventDescription: "Optimal Flow",
  muteSounds: false
};

const initialStats: SimStats = {
  activeVehicles: 0,
  avgWaitingTime: 0,
  congestionPercentage: 0,
  signalEfficiency: 100,
  fuelConsumption: 0,
  co2Emissions: 0,
  accidentCount: 0,
  emergencyResponseTime: 0,
  score: 100, // starting score
  budget: 4200000,
  population: 1200000
};

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("HOME");
  const [config, setConfig] = useState<SimConfig>(initialConfig);
  const [stats, setStats] = useState<SimStats>(initialStats);
  const [subMode, setSubMode] = useState<GameSubMode>(GameSubMode.SANDBOX);
  const [engine, setEngine] = useState<TrafficEngine | null>(null);
  
  // Achievements list
  const [achievements, setAchievements] = useState<Achievement[]>([
    { id: "master", title: "Traffic Master", description: "Optimize gridlock load to less than 15% congestion", unlocked: false, icon: "🏆" },
    { id: "hero", title: "Emergency Hero", description: "Clear emergency accident event", unlocked: false, icon: "🥇" },
    { id: "vehicles", title: "1000 Vehicles Managed", description: "Accumulatively secure a score above 200", unlocked: false, icon: "🥈" },
    { id: "perfect", title: "Perfect Signal Timing", description: "Sustain grid flow efficiency above 95%", unlocked: false, icon: "⭐" }
  ]);

  const [activeToast, setActiveToast] = useState<string | null>(null);

  // Initialize central engine instance
  useEffect(() => {
    // Attempt load from localStorage first
    const savedConfig = localStorage.getItem("traffic_ops_config");
    let initialConf = initialConfig;
    if (savedConfig) {
      try {
        initialConf = JSON.parse(savedConfig);
        Sounds.setMute(initialConf.muteSounds);
      } catch (e) {
        console.warn("Stale config cache cleared.");
      }
    }

    const eng = new TrafficEngine(800, 600, initialConf, { ...initialStats });
    setEngine(eng);
    setConfig(initialConf);
  }, []);

  // Sync state tweaks downstream to core physics engine
  const handleConfigChange = (newConfig: Partial<SimConfig>) => {
    const updated = { ...config, ...newConfig };
    setConfig(updated);
    
    // Save to cache
    localStorage.setItem("traffic_ops_config", JSON.stringify(updated));

    if (engine) {
      engine.config = updated;
      
      // Handle setting adjustment responses
      if (newConfig.densityLevel) {
        let rate = "LOW";
        if (newConfig.densityLevel === "LOW") {
          engine.config.spawnRate = 0.08;
          engine.stats.population = 600000;
          engine.stats.budget = 2400000;
        } else if (newConfig.densityLevel === "MEDIUM") {
          engine.config.spawnRate = 0.16;
          engine.stats.population = 1200000;
          engine.stats.budget = 4200000;
        } else if (newConfig.densityLevel === "HIGH") {
          engine.config.spawnRate = 0.28;
          engine.stats.population = 2100000;
          engine.stats.budget = 6800000;
        } else if (newConfig.densityLevel === "EXTREME") {
          engine.config.spawnRate = 0.45;
          engine.stats.population = 3900000;
          engine.stats.budget = 9900000;
        }
      }
    }
  };

  const handleStatsChange = (newStats: SimStats) => {
    setStats(newStats);

    // Achievements check logic trigger
    setAchievements(prev => {
      let changed = false;
      const updated = prev.map(ach => {
        if (ach.unlocked) return ach;

        let meetsRequirement = false;
        if (ach.id === "master" && newStats.activeVehicles > 5 && newStats.congestionPercentage < 15) {
          meetsRequirement = true;
        }
        if (ach.id === "hero" && newStats.accidentCount > 0 && newStats.emergencyResponseTime > 1) {
          // Unlocks when they handle dynamic accident resolution
          meetsRequirement = true;
        }
        if (ach.id === "vehicles" && newStats.score > 200) {
          meetsRequirement = true;
        }
        if (ach.id === "perfect" && newStats.activeVehicles > 8 && newStats.signalEfficiency > 95) {
          meetsRequirement = true;
        }

        if (meetsRequirement) {
          changed = true;
          setActiveToast(ach.title);
          if (!config.muteSounds) Sounds.playAchievement();
          // Hide toast after timer
          setTimeout(() => setActiveToast(null), 4000);
          return { ...ach, unlocked: true, dateUnlocked: new Date().toISOString().split("T")[0] };
        }
        return ach;
      });

      return changed ? updated : prev;
    });
  };

  // Switch tabs safely
  const handleTabChange = (tab: ActiveTab) => {
    setActiveTab(tab);
    if (!config.muteSounds) Sounds.playClick();
  };

  // Launch modes from welcoming splash screen
  const handleStartSimulation = (sub: GameSubMode) => {
    setSubMode(sub);
    setActiveTab("SIMULATE");
    
    if (engine) {
      engine.reset({ ...initialStats });
      
      // Preset config templates depending on Challenge scenarios
      if (sub === GameSubMode.CHALLENGE_RUSH) {
        handleConfigChange({
          densityLevel: "EXTREME",
          aiControllerEnabled: false,
          activeEvent: DynamicEvent.NONE,
          eventDescription: "Congestion peak overload!"
        });
      } else if (sub === GameSubMode.CHALLENGE_EMERGENCY) {
        handleConfigChange({
          densityLevel: "HIGH",
          aiControllerEnabled: true,
          activeEvent: DynamicEvent.NONE,
          eventDescription: "Secure priority path alignment for emergency response times."
        });
        setTimeout(() => {
          if (engine) engine.triggerEmergencySiren();
        }, 3000);
      } else if (sub === GameSubMode.CHALLENGE_ACCIDENT) {
        handleConfigChange({
          densityLevel: "MEDIUM",
          aiControllerEnabled: true,
          activeEvent: DynamicEvent.ACCIDENT,
          eventDescription: "Avoid roadblock backups under severe collision events."
        });
        setTimeout(() => {
          if (engine) engine.triggerAccident();
        }, 1500);
      } else {
        // Standard Sandbox
        handleConfigChange({
          densityLevel: "MEDIUM",
          aiControllerEnabled: true,
          activeEvent: DynamicEvent.NONE,
          eventDescription: "Unlimited grid editing sandbox."
        });
      }
    }
  };

  return (
    <div className="min-h-screen relative overflow-x-hidden bg-[#131313] text-[#e5e2e1] antialiased font-body-md select-none">
      
      {/* City Radar Backdrop Decoration */}
      <div className="fixed inset-0 z-0 select-none pointer-events-none overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-black/85 via-transparent to-[#131313] z-10" />
        <img 
          src="https://lh3.googleusercontent.com/aida-public/AB6AXuBYge_Z9qAcSLbncs8WV7PHFLueSoxTPkbZGSJQrPW74sZHMrSY3amyaCbLjJs0lCA5W6NCD_seAAcZyW3LzDURH0VQ7tzdMOlPpyLX8bzBUeKzYiL8aJcdB1Jsmx7d5nNyluemw5ZezVyPT5tmyZu6nmYCyliCbcPiz78YUja-xF5_guKzgpaGHNPUjK0UDLzyUzAbLMDGCJVD2VO1z66gaHht5-rdhoGyDapbpbfWyR1o6od3vrguquF7_iXGp4cshNeDwlG2mLse" 
          alt="Futuristic city layout overlay" 
          className="w-full h-full object-cover opacity-20 mix-blend-overlay scale-110"
        />
        
        {/* Fine scanline overlay */}
        <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-[#00d2ff]/20 to-transparent animate-[scan_6s_linear_infinite]" />
      </div>

      {/* Top Universal App Header */}
      <header className="fixed top-0 left-0 w-full z-50 flex justify-between items-center px-gutter-mobile py-stack-md bg-surface/60 backdrop-blur-xl border-b border-white/10 shadow-[0_4px_20px_rgba(0,0,0,0.4)]">
        <div className="flex items-center gap-3">
          <button 
            type="button"
            onClick={() => handleTabChange("HOME")}
            className="material-symbols-outlined text-primary hover:bg-white/5 p-1 transition-colors rounded cursor-pointer"
          >
            grid_view
          </button>
          
          <div className="flex flex-col">
            <span className="font-label-caps text-[10px] tracking-widest text-[#00d2ff] uppercase font-bold">
              TRAFFIC_OPS_v1.0
            </span>
            <span className="font-headline-sm text-xs font-mono text-outline uppercase tracking-wider">
              {activeTab === "HOME" ? "OPERATIONAL_DASHBOARD" : `${activeTab}_MODE`}
            </span>
          </div>
        </div>

        {/* Sync items */}
        <div className="hidden md:flex items-center gap-stack-lg">
          <div className="flex flex-col items-end">
            <span className="font-label-caps text-[9px] text-outline">VEHICLES_ACTIVE</span>
            <span className="font-data-display text-base text-on-surface">{stats.activeVehicles}</span>
          </div>
          <div className="flex flex-col items-end">
            <span className="font-label-caps text-[9px] text-outline">GRID_EFFICIENCY</span>
            <span className="font-data-display text-base text-secondary-fixed">{stats.signalEfficiency.toFixed(0)}%</span>
          </div>
          <div className="flex flex-col items-end">
            <span className="font-label-caps text-[9px] text-outline">SCORE_LEVEL</span>
            <span className="font-data-display text-base text-yellow-400">{Math.round(stats.score)}</span>
          </div>
          
          <div className="h-6 w-[1px] bg-white/10" />

          {/* Blink indicator */}
          <div className="flex items-center gap-1.5 bg-[#00d2ff]/10 px-3 py-1 rounded-full border border-[#00d2ff]/20">
            <span className="w-2 h-2 rounded-full bg-primary-container animate-pulse" />
            <span className="font-label-caps text-[9px] text-primary-container font-mono tracking-widest uppercase">LIVE_GRID</span>
          </div>
        </div>

        {/* Mute on Handheld viewport */}
        <button 
          onClick={() => handleTabChange("STATS")}
          className="md:hidden material-symbols-outlined text-on-surface-variant hover:text-white cursor-pointer"
        >
          monitoring
        </button>
      </header>

      {/* Side Rail Dock (Hidden on mobile) */}
      <Sidebar 
        activeTab={activeTab} 
        onTabChange={handleTabChange} 
        config={config} 
        onConfigChange={handleConfigChange} 
      />

      {/* Main Container Layout (offset side width on desktop) */}
      <div className="md:pl-80 pt-16 pb-24 md:pb-8 min-h-screen relative z-10 flex flex-col justify-start">
        <main className="flex-1 flex flex-col">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="flex-1 flex flex-col"
            >
              {activeTab === "HOME" && (
                <Home 
                  onStartSimulation={handleStartSimulation} 
                  onViewStats={() => handleTabChange("STATS")}
                  onViewLeaderboard={() => handleTabChange("LEADERBOARD")}
                />
              )}

              {activeTab === "SIMULATE" && (
                <SimulationCanvas
                  engine={engine}
                  config={config}
                  stats={stats}
                  subMode={subMode}
                  onConfigChange={handleConfigChange}
                  onStatsChange={handleStatsChange}
                />
              )}

              {activeTab === "STATS" && (
                <StatsDashboard 
                  stats={stats} 
                  config={config} 
                />
              )}

              {activeTab === "MODES" && (
                <div className="p-gutter-mobile md:p-gutter-desktop space-y-gutter-desktop max-w-5xl mx-auto">
                  <header>
                    <span className="text-primary-container font-label-caps text-xs block mb-1">COMMAND SYNAPSE</span>
                    <h2 className="font-headline-lg text-headline-lg text-on-surface uppercase">AI_ADVISOR_TERMINAL</h2>
                    <p className="text-on-surface-variant text-sm mt-1 leading-relaxed">
                      Analyze metrics and query recommendations from Gemini to optimize signal throughput, clear emergency sectors, and limit fuel waste.
                    </p>
                  </header>
                  <AIAdvisor stats={stats} config={config} />
                </div>
              )}

              {activeTab === "LEADERBOARD" && (
                <div className="p-gutter-mobile md:p-gutter-desktop">
                  <Leaderboard score={stats.score} currentMode={subMode} />
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Handheld Bottom Deck Navigation Bar */}
      <nav className="md:hidden fixed bottom-4 left-1/2 -translate-x-1/2 w-[92%] z-50 flex h-16 bg-[#131215]/85 backdrop-blur-2xl border border-white/10 rounded-full shadow-[0_-4px_25px_rgba(0,0,0,0.6)] justify-around items-center px-4">
        <button 
          onClick={() => handleTabChange("HOME")} 
          className={`flex flex-col items-center justify-center p-2 cursor-pointer transition-all ${activeTab === "HOME" ? "text-primary-container scale-110" : "text-outline opacity-60"}`}
        >
          <span className="material-symbols-outlined text-[20px]">home</span>
          <span className="text-[8px] font-label-caps mt-0.5">LAUNCH</span>
        </button>

        <button 
          onClick={() => handleTabChange("SIMULATE")} 
          className={`flex flex-col items-center justify-center p-2 cursor-pointer transition-all ${activeTab === "SIMULATE" ? "text-primary-container scale-110" : "text-outline opacity-60"}`}
        >
          <span className="material-symbols-outlined text-[20px]">map</span>
          <span className="text-[8px] font-label-caps mt-0.5">SIMULATE</span>
        </button>

        <button 
          onClick={() => handleTabChange("STATS")} 
          className={`flex flex-col items-center justify-center p-2 cursor-pointer transition-all ${activeTab === "STATS" ? "text-primary-container scale-110" : "text-outline opacity-60"}`}
        >
          <span className="material-symbols-outlined text-[20px]">monitoring</span>
          <span className="text-[8px] font-label-caps mt-0.5">STATS</span>
        </button>

        <button 
          onClick={() => handleTabChange("MODES")} 
          className={`flex flex-col items-center justify-center p-2 cursor-pointer transition-all ${activeTab === "MODES" ? "text-primary-container scale-110" : "text-outline opacity-60"}`}
        >
          <span className="material-symbols-outlined text-[20px]">psychology</span>
          <span className="text-[8px] font-label-caps mt-0.5">ADVISOR</span>
        </button>

        <button 
          onClick={() => handleTabChange("LEADERBOARD")} 
          className={`flex flex-col items-center justify-center p-2 cursor-pointer transition-all ${activeTab === "LEADERBOARD" ? "text-primary-container scale-110" : "text-outline opacity-60"}`}
        >
          <span className="material-symbols-outlined text-[20px]">emoji_events</span>
          <span className="text-[8px] font-label-caps mt-0.5">RANKS</span>
        </button>
      </nav>

      {/* Floating unlock toast toast notifications */}
      <AnimatePresence>
        {activeToast && (
          <motion.div
            initial={{ opacity: 0, x: -50, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 50, scale: 0.9 }}
            className="fixed top-20 left-6 z-50 bg-[#2ff801]/10 border border-[#2ff801]/30 text-white rounded-xl shadow-2xl p-4 flex items-center gap-3 backdrop-blur-md max-w-sm"
          >
            <span className="text-2xl animate-bounce">🏆</span>
            <div>
              <span className="block text-[10px] font-label-caps text-[#2ff801] font-bold uppercase tracking-wider">ACHIEVEMENT COMPLETED</span>
              <p className="font-headline-sm text-sm font-semibold text-white">{activeToast}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
