import React, { useState, useEffect } from "react";
import { SimStats, SimConfig, DynamicEvent } from "../types";
import { Sounds } from "./Sounds";

interface StatsDashboardProps {
  stats: SimStats;
  config: SimConfig;
  onRefreshAdvisor?: () => void;
}

export default function StatsDashboard({ stats, config, onRefreshAdvisor }: StatsDashboardProps) {
  const [activeSegment, setActiveSegment] = useState<string>("G1");
  const [simEfficiency, setSimEfficiency] = useState(88);

  // Micro fluctuation for realistic cockpit vibe
  useEffect(() => {
    const interval = setInterval(() => {
      setSimEfficiency(prev => {
        const offset = (Math.random() - 0.5) * 1.2;
        return Math.max(75, Math.min(99, Math.round(prev + offset)));
      });
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  const handleBarHover = () => {
    if (!config.muteSounds) Sounds.playClick();
  };

  return (
    <div className="relative z-10 p-gutter-desktop text-on-surface max-w-7xl mx-auto space-y-stack-lg">
      
      {/* Dashboard Top Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-stack-md border-b border-white/5 pb-stack-md">
        <div>
          <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-wide">
            ANALYTICS_OVERVIEW
          </h1>
          <p className="text-on-surface-variant text-sm mt-1 leading-relaxed">
            Real-time urban diagnostic, fuel consumption metrics, and grid efficiency throughput analysis.
          </p>
        </div>
        <div className="flex items-center gap-3 bg-surface-container-low px-4 py-2 border border-white/5 rounded-lg">
          <span className="font-label-caps text-label-caps text-on-surface-variant">SYNC_STATUS:</span>
          <span className="text-secondary-fixed font-label-caps text-label-caps animate-pulse shadow-[0_0_8px_rgba(47,214,255,0.2)]">
            {config.aiControllerEnabled ? "AI_OPTIMIZED" : "MANUAL_CONTROL"}
          </span>
        </div>
      </div>

      {/* Bento Grid Layout */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-stack-md">
        
        {/* Panel 1: Congestion Heatmap (Medium Left) */}
        <section className="md:col-span-8 bg-surface-container/40 backdrop-blur-md rounded-xl overflow-hidden border border-white/10 flex flex-col">
          <div className="px-stack-md py-3 border-b border-white/5 flex justify-between items-center bg-white/5">
            <span className="font-label-caps text-label-caps text-primary opacity-80">
              CONGESTION_HEATMAP_RADAR
            </span>
            <div className="flex gap-2">
              <span className="w-2 h-2 rounded-full bg-secondary-fixed animate-ping" />
              <div className="flex gap-1.5 text-[10px] font-label-caps text-outline">
                <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 bg-green-500 rounded-full" /> Low</span>
                <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 bg-yellow-500 rounded-full" /> Mid</span>
                <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 bg-red-500 rounded-full" /> Jam</span>
              </div>
            </div>
          </div>
          
          <div className="relative h-[320px] md:h-[380px] bg-[#0d0d12] overflow-hidden flex items-center justify-center">
            {/* Blueprint Grid Lines Overlay */}
            <div 
              className="absolute inset-0 opacity-15"
              style={{
                backgroundImage: `linear-gradient(rgba(0, 210, 255, 0.15) 1px, transparent 1px),
                                  linear-gradient(90deg, rgba(0, 210, 255, 0.15) 1px, transparent 1px)`,
                backgroundSize: '30px 30px'
              }}
            />

            {/* Glowing heatmap nodes */}
            <div className="absolute top-[25%] left-[25%] w-24 h-24 bg-green-500/20 blur-xl rounded-full" />
            <div className="absolute top-[45%] left-[55%] w-32 h-32 bg-yellow-500/15 blur-2xl rounded-full" />
            <div className={`absolute top-[65%] left-[30%] w-36 h-36 blur-3xl rounded-full transition-all duration-1000 ${stats.congestionPercentage > 45 ? "bg-red-500/35" : "bg-orange-500/20"}`} />
            <div className="absolute top-[15%] left-[75%] w-20 h-20 bg-green-500/10 blur-xl rounded-full" />

            {/* High-tech overlay coordinates */}
            <div className="absolute top-4 left-4 font-mono text-[9px] text-primary/40 space-y-0.5">
              <p>RADAR_REF_S: CHG33_GRID</p>
              <p>LAT: 41.8781° N | LON: 87.6298° W</p>
              <p>SCAN_INDEX_04: OK</p>
            </div>

            {/* Simulated Live Street intersections */}
            <svg className="w-full h-full absolute inset-0 text-white/5 pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
              <line x1="25" y1="0" x2="25" y2="100" stroke="currentColor" strokeWidth="1" />
              <line x1="50" y1="0" x2="50" y2="100" stroke="currentColor" strokeWidth="1" />
              <line x1="75" y1="0" x2="75" y2="100" stroke="currentColor" strokeWidth="1" />
              <line x1="0" y1="28" x2="100" y2="28" stroke="currentColor" strokeWidth="1" />
              <line x1="0" y1="56" x2="100" y2="56" stroke="currentColor" strokeWidth="1" />
              <line x1="0" y1="84" x2="100" y2="84" stroke="currentColor" strokeWidth="1" />
            </svg>

            {/* Floating metrics display */}
            <div className="absolute top-4 right-4 z-10">
              <div className="bg-surface-container-low/90 backdrop-blur-md p-stack-sm rounded border border-white/15 flex items-center gap-3">
                <div className="text-right">
                  <p className="font-label-caps text-[9px] text-outline">CONGESTION INDX</p>
                  <p className="font-data-display text-lg text-primary">{stats.congestionPercentage}%</p>
                </div>
                <span className={`material-symbols-outlined text-primary-container ${stats.congestionPercentage > 40 ? "animate-bounce text-red-500" : "text-primary"}`}>
                  {stats.congestionPercentage > 40 ? "warning" : "trending_up"}
                </span>
              </div>
            </div>

            <div className="absolute bottom-4 left-4 z-10 bg-surface-container-lowest/80 p-2 rounded border border-white/5 text-[10px] font-mono text-outline flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary-fixed animate-ping" />
              FEED_SYNC_OPERATIONAL
            </div>
          </div>
        </section>

        {/* Panel 2: Live Metrics Column (Right Cards) */}
        <div className="md:col-span-4 flex flex-col gap-stack-md">
          
          {/* Average Wait Time */}
          <div className="bg-surface-container/40 backdrop-blur-md p-stack-md rounded-xl flex items-center justify-between border border-white/10 relative overflow-hidden group">
            <div className="absolute right-0 top-0 w-24 h-24 bg-primary/5 blur-xl group-hover:bg-primary/10 transition-all rounded-full" />
            <div>
              <span className="font-label-caps text-label-caps text-on-surface-variant flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[14px]">schedule</span>
                AVG_WAIT_TIME
              </span>
              <p className="font-data-display text-3xl text-primary mt-2">
                {stats.avgWaitingTime.toFixed(1)}s
              </p>
              <p className="text-[10px] text-outline mt-1 font-mono">SEC PER INTERSECTION</p>
            </div>
            
            <div className="h-16 w-20 flex items-end justify-end gap-1 pb-1">
              <div className="w-1.5 bg-primary/25 rounded-t h-[30%]" />
              <div className="w-1.5 bg-primary/40 rounded-t h-[52%]" />
              <div className="w-1.5 bg-primary/65 rounded-t h-[78%]" />
              <div className="w-1.5 bg-primary rounded-t h-[95%] animate-pulse" />
            </div>
          </div>

          {/* Fuel Consumption */}
          <div className="bg-surface-container/40 backdrop-blur-md p-stack-md rounded-xl flex items-center justify-between border border-white/10 group relative overflow-hidden">
            <div className="absolute right-0 top-0 w-24 h-24 bg-secondary/5 blur-xl rounded-full" />
            <div>
              <span className="font-label-caps text-label-caps text-on-surface-variant flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[14px]">local_gas_station</span>
                FUEL_CONSUMPTION
              </span>
              <p className="font-data-display text-3xl text-secondary-fixed mt-2">
                {Math.round(stats.fuelConsumption).toLocaleString()}L
              </p>
              <p className="text-[10px] text-outline mt-1 font-mono">ACCUMULATED ENGINE BURN</p>
            </div>
            <span className="material-symbols-outlined text-secondary-container text-4xl opacity-55 animate-pulse">
              local_gas_station
            </span>
          </div>

          {/* CO2 Emissions */}
          <div className="bg-surface-container/40 backdrop-blur-md p-stack-md rounded-xl flex items-center justify-between border border-white/10 group relative overflow-hidden">
            <div className="absolute right-0 top-0 w-24 h-24 bg-tertiary-container/5 blur-xl rounded-full" />
            <div>
              <span className="font-label-caps text-label-caps text-on-surface-variant flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[14px]">co2</span>
                CO2_TOTAL_EMISSION
              </span>
              <p className="font-data-display text-3xl text-tertiary mt-2">
                {stats.co2Emissions.toFixed(1)}kg
              </p>
              <p className="text-[10px] text-outline mt-1 font-mono">CARBON CONVERSION NET</p>
            </div>
            <span className="material-symbols-outlined text-tertiary text-4xl opacity-50">
              cloud
            </span>
          </div>
        </div>

        {/* Panel 3: Efficiency Trend (Bottom Left - Row of 6 bars) */}
        <section className="md:col-span-7 bg-surface-container/40 backdrop-blur-md rounded-xl overflow-hidden border border-white/10">
          <div className="px-stack-md py-3 border-b border-white/5 bg-white/5 flex justify-between items-center">
            <span className="font-label-caps text-label-caps text-primary opacity-80">
              EFFICIENCY_FLOW_METRICS_24H
            </span>
            <span className="font-mono text-[10px] text-outline">COMPLIANCE STATE: {simEfficiency}%</span>
          </div>
          
          <div className="p-stack-md h-[210px] flex items-end justify-between gap-stack-md md:gap-stack-lg">
            {[
              { time: "00:00", val: 68 },
              { time: "04:00", val: 42 },
              { time: "08:00", val: 78 },
              { time: "12:00", val: 89 },
              { time: "16:00", val: 61 },
              { time: "20:00", val: 48 },
              { time: "LIVE", val: simEfficiency }
            ].map((bar, i) => (
              <div 
                key={i} 
                className="flex-1 flex flex-col items-center group cursor-pointer"
                onMouseEnter={handleBarHover}
              >
                <div className="w-full bg-primary-container/10 rounded-t relative h-[130px] transition-colors group-hover:bg-primary-container/20">
                  <div 
                    className="absolute bottom-0 left-0 w-full rounded-t transition-all duration-1000 ease-out fill-origin"
                    style={{
                      height: `${bar.val}%`,
                      background: bar.time === "LIVE" 
                        ? "linear-gradient(to top, #00d2ff, #2ff801)" 
                        : "linear-gradient(to top, rgba(0, 210, 255, 0.4), rgba(0, 210, 255, 0.8))"
                    }}
                  />
                </div>
                <span className="font-label-caps text-[9px] mt-2 opacity-50 font-mono text-center">
                  {bar.time}
                </span>
                <span className="font-mono text-[8px] text-primary invisible group-hover:visible absolute -mt-4 bg-[#111] px-1 py-0.5 rounded border border-white/10">
                  {bar.val}%
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Panel 4: Emergency Response Time (Bottom Right) */}
        <section className={`md:col-span-5 bg-surface-container/40 backdrop-blur-md rounded-xl overflow-hidden border transition-all duration-300 ${stats.accidentCount > 0 ? "border-red-500/50 shadow-[0_0_15px_rgba(255,49,49,0.2)]" : "border-white/10"}`}>
          <div className={`px-stack-md py-3 border-b border-white/5 font-label-caps text-label-caps flex justify-between items-center ${stats.accidentCount > 0 ? "bg-red-500/10 text-red-500" : "bg-white/5 opacity-80"}`}>
            <span>TACTICAL_RESPONSE_METRICS</span>
            {stats.accidentCount > 0 && <span className="animate-pulse text-[10px] font-bold">ACCIDENT_REPORTED</span>}
          </div>
          
          <div className="p-stack-md flex flex-col gap-stack-md">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-headline-sm text-lg text-on-surface">EMERGENCY_DISPATCH</h3>
                <p className="text-[11px] text-on-surface-variant leading-tight">Average clearance speed to blocked sectors.</p>
              </div>
              <div className="text-right">
                <p className={`font-data-display text-3xl font-bold ${stats.accidentCount > 0 ? "text-red-500" : "text-primary-container"}`}>
                  {stats.emergencyResponseTime > 0 ? `${Math.floor(stats.emergencyResponseTime / 60)}:${String(Math.floor(stats.emergencyResponseTime % 60)).padStart(2, "0")}` : "0:00"}
                </p>
                <p className="font-label-caps text-[9px] text-outline mt-1">SECONDS TO CLEAR</p>
              </div>
            </div>

            {/* Simulated target response progress bar */}
            <div className="w-full bg-white/5 h-2 rounded-full overflow-hidden">
              <div 
                className={`h-full rounded-full transition-all duration-1000 ${stats.accidentCount > 0 ? "bg-red-500" : "bg-primary-container"}`}
                style={{ width: `${stats.accidentCount > 0 ? 82 : 24}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-stack-sm pt-1">
              <div className="bg-white/5 p-2 rounded border border-white/5">
                <p className="font-label-caps text-[9px] text-on-surface-variant">ACTIVE_DISPATCHES</p>
                <p className="font-data-display text-on-surface ml-1 mt-1">
                  {stats.accidentCount > 0 ? "1 ACTIVE" : "0 ACTIVE"}
                </p>
              </div>
              <div className="bg-white/5 p-2 rounded border border-white/5">
                <p className="font-label-caps text-[9px] text-on-surface-variant">SECTOR_BACKUP</p>
                <p className="font-data-display text-on-surface ml-1 mt-1">
                  {stats.congestionPercentage > 50 ? "CRITICAL" : stats.congestionPercentage > 25 ? "MODERATE" : "MINIMAL"}
                </p>
              </div>
            </div>
          </div>
        </section>

      </div>
    </div>
  );
}
