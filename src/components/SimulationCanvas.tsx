import React, { useRef, useEffect, useState } from "react";
import { TrafficEngine } from "../trafficEngine";
import { SimStats, SimConfig, GameSubMode, DynamicEvent, VehicleType } from "../types";
import { Sounds } from "./Sounds";

interface SimulationCanvasProps {
  engine: TrafficEngine | null;
  config: SimConfig;
  stats: SimStats;
  subMode: GameSubMode;
  onConfigChange: (newConfig: Partial<SimConfig>) => void;
  onStatsChange: (newStats: Partial<SimStats>) => void;
}

export default function SimulationCanvas({
  engine,
  config,
  stats,
  subMode,
  onConfigChange,
  onStatsChange
}: SimulationCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [selectedTool, setSelectedTool] = useState<string>("BUILD_ROAD");
  const [currentTimeStr, setCurrentTimeStr] = useState("08:42:01");

  // Keep digital clock ticking
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setCurrentTimeStr(now.toTimeString().split(" ")[0]);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Set up resize observer on canvas container
  useEffect(() => {
    if (!containerRef.current || !engine) return;

    const resizeObserver = new ResizeObserver(entries => {
      for (let entry of entries) {
        const { width, height } = entry.contentRect;
        // Make sure engine knows the updated grid bounds
        engine.updateSize(Math.max(600, width), Math.max(500, height));
      }
    });

    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, [engine]);

  // Main high frequency canvas paint render loop
  useEffect(() => {
    let animId: number;
    let lastTime = performance.now();

    const drawLoop = (now: number) => {
      const deltaSec = (now - lastTime) / 1000;
      lastTime = now;

      if (engine && canvasRef.current) {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d");
        
        if (ctx) {
          // Keep canvas dimensions synced with state sizing
          canvas.width = engine.width;
          canvas.height = engine.height;

          // Process calculations
          engine.update(deltaSec);

          // Update stats callback
          onStatsChange({ ...engine.stats });

          // Paint Scene
          ctx.clearRect(0, 0, canvas.width, canvas.height);

          // 1. Dark Blueprint Grid lines
          ctx.fillStyle = "#131313";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          
          ctx.strokeStyle = "rgba(0, 210, 255, 0.04)";
          ctx.lineWidth = 1;
          const gridSize = 40;
          for (let x = 0; x < canvas.width; x += gridSize) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, canvas.height);
            ctx.stroke();
          }
          for (let y = 0; y < canvas.height; y += gridSize) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(canvas.width, y);
            ctx.stroke();
          }

          // 2. Draw Roads Network (Horizontal and Vertical)
          ctx.fillStyle = "#1b1b22";
          engine.horizontalRoads.forEach(y => {
            ctx.fillRect(0, y - engine.roadWidth / 2, canvas.width, engine.roadWidth);
            
            // Draw lane division lines (Yellow dashed)
            ctx.strokeStyle = "#e59f00";
            ctx.lineWidth = 1.5;
            ctx.setLineDash([12, 10]);
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(canvas.width, y);
            ctx.stroke();
            ctx.setLineDash([]); // clear dash

            // Outer lane boundaries
            ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(0, y - engine.roadWidth / 2);
            ctx.lineTo(canvas.width, y - engine.roadWidth / 2);
            ctx.moveTo(0, y + engine.roadWidth / 2);
            ctx.lineTo(canvas.width, y + engine.roadWidth / 2);
            ctx.stroke();
          });

          engine.verticalRoads.forEach(x => {
            ctx.fillRect(x - engine.roadWidth / 2, 0, engine.roadWidth, canvas.height);
            
            // Lane division (Yellow dashed)
            ctx.strokeStyle = "#e59f00";
            ctx.lineWidth = 1.5;
            ctx.setLineDash([12, 10]);
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, canvas.height);
            ctx.stroke();
            ctx.setLineDash([]);

            // Boundaries
            ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(x - engine.roadWidth / 2, 0);
            ctx.lineTo(x - engine.roadWidth / 2, canvas.height);
            ctx.moveTo(x + engine.roadWidth / 2, 0);
            ctx.lineTo(x + engine.roadWidth / 2, canvas.height);
            ctx.stroke();
          });

          // 3. Draw Intersections
          engine.intersections.forEach(inter => {
            // Draw visual intersection layout
            ctx.fillStyle = "#20202a";
            ctx.fillRect(
              inter.x - engine.roadWidth / 2,
              inter.y - engine.roadWidth / 2,
              engine.roadWidth,
              engine.roadWidth
            );

            // Outlines around inter
            ctx.strokeStyle = "rgba(0, 210, 255, 0.15)";
            ctx.lineWidth = 1;
            ctx.strokeRect(
              inter.x - engine.roadWidth / 2 - 2,
              inter.y - engine.roadWidth / 2 - 2,
              engine.roadWidth + 4,
              engine.roadWidth + 4
            );

            // Special roundabout visuals for center 'E' node
            if (inter.isRoundabout) {
              ctx.strokeStyle = "#00D2FF";
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.arc(inter.x, inter.y, engine.roadWidth / 2 - 2, 0, Math.PI * 2);
              ctx.stroke();

              ctx.fillStyle = "#15151b";
              ctx.beginPath();
              ctx.arc(inter.x, inter.y, 14, 0, Math.PI * 2);
              ctx.fill();

              ctx.strokeStyle = "rgba(0, 210, 255, 0.4)";
              ctx.lineWidth = 1;
              ctx.stroke();
            } else if (inter.signal) {
              // Draw Traffic Light Poles/Bars representing current states
              const ewColor = inter.signal.eastWest === "GREEN" ? "#2ae500" : inter.signal.eastWest === "YELLOW" ? "#ffca00" : "#ff3131";
              const nsColor = inter.signal.northSouth === "GREEN" ? "#2ae500" : inter.signal.northSouth === "YELLOW" ? "#ffca00" : "#ff3131";

              // EW Light indicators
              ctx.fillStyle = ewColor;
              ctx.beginPath();
              ctx.arc(inter.x - engine.roadWidth / 2 - 8, inter.y, 4, 0, Math.PI * 2);
              ctx.arc(inter.x + engine.roadWidth / 2 + 8, inter.y, 4, 0, Math.PI * 2);
              ctx.fill();

              // NS Light indicators
              ctx.fillStyle = nsColor;
              ctx.beginPath();
              ctx.arc(inter.x, inter.y - engine.roadWidth / 2 - 8, 4, 0, Math.PI * 2);
              ctx.arc(inter.x, inter.y + engine.roadWidth / 2 + 8, 4, 0, Math.PI * 2);
              ctx.fill();

              // Label indicating remaining signal time
              ctx.fillStyle = "rgba(255,255,255,0.7)";
              ctx.font = "bold 9px monospace";
              ctx.textAlign = "center";
              ctx.fillText(`${Math.ceil(inter.signal.timer)}s`, inter.x, inter.y + 3);

              if (inter.manualOverride) {
                ctx.fillStyle = "#00D2FF";
                ctx.font = "7px sans-serif";
                ctx.fillText("MANUAL", inter.x, inter.y - 14);
              }
            }

            // Pedestrian crossing representation
            if (inter.pedestrianCrossing && inter.pedestrianCrossing.active) {
              ctx.strokeStyle = "#ffffff";
              ctx.lineWidth = 1.5;
              ctx.setLineDash([4, 4]);

              // East/West crosswalk lanes
              ctx.beginPath();
              ctx.moveTo(inter.x - engine.roadWidth / 2, inter.y - engine.roadWidth / 2 + 3);
              ctx.lineTo(inter.x + engine.roadWidth / 2, inter.y - engine.roadWidth / 2 + 3);
              ctx.stroke();

              ctx.fillStyle = "#2ae500";
              ctx.font = "8px 'Material Symbols Outlined'";
              ctx.fillText("🚶", inter.x, inter.y - 8);
              ctx.setLineDash([]);
            }
          });

          // 4. Paint Vehicles list
          engine.vehicles.forEach(v => {
            ctx.save();
            ctx.translate(v.x, v.y);
            ctx.rotate(v.angle);

            // Shadow / Underglow
            ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
            ctx.fillRect(-v.width / 2, -v.height / 2 + 1, v.width, v.height);

            // Vehicle body
            ctx.fillStyle = v.color;
            ctx.fillRect(-v.width / 2, -v.height / 2, v.width, v.height);

            // Windshield/Windows
            ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
            ctx.fillRect(v.width / 2 - 5, -v.height / 2 + 2, 2, v.height - 4);

            // Front/Rear Lights
            if (v.speed < 0.2) {
              // Brake lights
              ctx.fillStyle = "#ff0000";
              ctx.fillRect(-v.width / 2, -v.height / 2, 1, 1);
              ctx.fillRect(-v.width / 2, v.height / 2 - 1, 1, 1);
            }

            // Flashing Sirens for Emergency vehicles (Ambulance, Fire, Police)
            if (v.activeSiren) {
              const pulse = Math.round(now / 150) % 2 === 0;
              ctx.fillStyle = pulse ? "#ff0000" : "#00d2ff";
              ctx.beginPath();
              ctx.arc(0, 0, 4, 0, Math.PI * 2);
              ctx.fill();
            }

            ctx.restore();

            // Render collision/warning indicators for stalled/stuck vehicles
            if (v.stuckTime > 8) {
              ctx.fillStyle = "#ff0000";
              ctx.beginPath();
              ctx.arc(v.x, v.y - 12, 6, 0, Math.PI * 2);
              ctx.fill();

              ctx.fillStyle = "#ffffff";
              ctx.font = "bold 9px monospace";
              ctx.textAlign = "center";
              ctx.fillText("⚠️", v.x, v.y - 9);
            }
          });

          // 5. Draw active Construction roadblock visual cues
          if (config.activeEvent === DynamicEvent.CONSTRUCTION) {
            const center = engine.intersections.find(i => i.id === "E");
            if (center) {
              ctx.strokeStyle = "#ff7200";
              ctx.lineWidth = 2;
              ctx.strokeRect(center.x - 45, center.y - 45, 90, 90);
              
              // Warning flag
              ctx.fillStyle = "#ff7200";
              ctx.font = "bold 14px sans-serif";
              ctx.fillText("🚧", center.x, center.y - 25);
            }
          }
        }
      }

      animId = requestAnimationFrame(drawLoop);
    };

    animId = requestAnimationFrame(drawLoop);
    return () => cancelAnimationFrame(animId);
  }, [engine, config]);

  // Click on canvas near intersection to override traffic lights
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current || !engine) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    // Search nearest intersection
    let nearestInter = null;
    let minDist = 40; // max click radius

    engine.intersections.forEach(inter => {
      const dist = Math.hypot(inter.x - clickX, inter.y - clickY);
      if (dist < minDist) {
        minDist = dist;
        nearestInter = inter;
      }
    });

    if (nearestInter) {
      // Manual click interaction triggers signal updates
      engine.toggleLightManual(nearestInter.id, "EW");
    }
  };

  // Button tool helpers
  const handleToolClick = (tool: string) => {
    Sounds.playClick();
    setSelectedTool(tool);

    if (tool === "SPAWN_VEHICLE" && engine) {
      engine.spawnVehicle();
    }
    if (tool === "SIREN" && engine) {
      engine.triggerEmergencySiren();
    }
    if (tool === "DEMOLISH" && engine) {
      engine.reset({ ...stats, score: 100 });
    }
    if (tool === "ZONING" && engine) {
      // Create sudden bottleneck accident
      engine.triggerAccident();
    }
  };

  const setSpeed = (mul: number) => {
    Sounds.playClick();
    onConfigChange({ speedMultiplier: mul });
  };

  return (
    <div id="simulation-viewport" className="relative flex-1 flex flex-col h-full select-none" ref={containerRef}>
      
      {/* HUD Info blocks (Top Right) */}
      <div className="absolute top-4 right-4 z-20 flex flex-col gap-2 pointer-events-none items-end">
        <div className="bg-surface-container/60 border border-white/10 p-2.5 rounded-lg flex flex-col text-right">
          <span className="font-label-caps text-[9px] text-outline">POPULATION_METRIC</span>
          <span className="font-data-display text-base text-on-surface">1.2M</span>
        </div>
        <div className="bg-surface-container/60 border border-white/10 p-2.5 rounded-lg flex flex-col text-right">
          <span className="font-label-caps text-[9px] text-outline">BUDGET_CAPITAL</span>
          <span className="font-data-display text-base text-secondary-fixed">$4.2M</span>
        </div>
        <div className="bg-surface-container/60 border border-white/10 p-2.5 rounded-lg flex flex-col text-right">
          <span className="font-label-caps text-[9px] text-outline">COCKPIT_LOCAL_TM</span>
          <span className="font-data-display text-base text-on-surface text-primary-container">{currentTimeStr}</span>
        </div>
      </div>

      {/* Toolbox Panel (Left) */}
      <div className="absolute top-4 left-4 z-20 flex flex-col gap-1">
        <div className="bg-surface-container/70 border border-white/10 p-1.5 rounded-lg flex flex-col gap-1 text-center">
          
          <button 
            onClick={() => handleToolClick("BUILD_ROAD")}
            className={`material-symbols-outlined p-2 rounded transition-all cursor-pointer ${selectedTool === "BUILD_ROAD" ? "bg-primary-container text-on-primary-fixed shadow-[0_0_8px_#00d2ff]" : "text-outline hover:bg-white/5"}`} 
            title="Spawn Standard Car"
          >
            edit_road
          </button>
          
          <button 
            onClick={() => handleToolClick("SPAWN_VEHICLE")}
            className={`material-symbols-outlined p-2 rounded text-outline hover:bg-white/5 transition-all cursor-pointer`}
            title="Trigger Instant Spawn"
          >
            commute
          </button>

          <button 
            onClick={() => handleToolClick("SIREN")}
            className={`material-symbols-outlined p-2 rounded text-outline hover:bg-white/5 transition-all cursor-pointer`}
            title="Siren Dispatch Patrol"
          >
            local_police
          </button>

          <button 
            onClick={() => handleToolClick("ZONING")}
            className={`material-symbols-outlined p-2 rounded text-outline hover:bg-white/5 transition-all cursor-pointer`}
            title="Artificially Trigger Grid Jam"
          >
            warning
          </button>

          <div className="h-[1px] w-full bg-white/10 my-1 font-mono" />

          <button 
            onClick={() => handleToolClick("DEMOLISH")}
            className={`material-symbols-outlined p-2 rounded text-outline hover:bg-red-500 hover:text-white transition-all cursor-pointer`}
            title="Erase Grid Backlogs"
          >
            delete
          </button>
        </div>
      </div>

      {/* Main Canvas Node */}
      <canvas 
        ref={canvasRef} 
        onClick={handleCanvasClick}
        className="w-full h-full block flex-1 cursor-crosshair"
      />

      {/* Floating Control Panel (Bottom) */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 w-[95%] max-w-4xl px-2">
        <div className="bg-surface-container/70 backdrop-blur-md p-stack-md rounded-xl flex flex-wrap items-center justify-between gap-stack-md border border-white/10 shadow-2xl">
          
          {/* Speed settings */}
          <div className="flex items-center gap-1.5 bg-surface-container-low p-1.5 rounded-lg border border-white/5">
            <span className="font-label-caps text-[10px] px-2 text-outline">SPEED</span>
            {[1, 2, 5].map(speed => (
              <button 
                key={speed}
                onClick={() => setSpeed(speed)}
                className={`px-3 py-1.5 rounded font-data-display text-xs transition-all cursor-pointer ${config.speedMultiplier === speed ? "bg-primary-container text-on-primary-fixed font-bold shadow-[0_0_8px_#00d2ff]" : "text-on-surface-variant hover:bg-white/5"}`}
              >
                {speed}X
              </button>
            ))}
          </div>

          {/* AI Controller timings toggle */}
          <div className="flex items-center gap-stack-md">
            <div className="flex flex-col">
              <span className="font-label-caps text-[10px] text-outline">AI CONTROLLER</span>
              <span className={`font-data-display text-[11px] font-bold ${config.aiControllerEnabled ? "text-primary-container animate-pulse" : "text-outline"}`}>
                {config.aiControllerEnabled ? "SYSTEM OPTIMIZED" : "MANUAL OVERRIDE"}
              </span>
            </div>
            
            <button 
              onClick={() => {
                Sounds.playClick();
                onConfigChange({ aiControllerEnabled: !config.aiControllerEnabled });
              }}
              className="w-12 h-6 bg-white/5 border border-white/10 rounded-full relative p-0.5 cursor-pointer flex items-center transition-all"
            >
              <div 
                className={`w-5 h-5 rounded-full shadow-lg transition-transform duration-300 ${config.aiControllerEnabled ? "translate-x-6 bg-primary-container" : "translate-x-0 bg-outline"}`}
              />
            </button>
          </div>

          {/* Emergency Alert Button */}
          <button 
            onClick={() => {
              Sounds.playClick();
              if (engine) engine.triggerAccident();
            }}
            className="flex items-center gap-2 bg-error-container hover:bg-[#b3141f] text-on-error-container hover:text-white px-5 py-3 rounded-lg border border-red-500/10 font-label-caps text-label-caps font-bold cursor-pointer shadow-[0_0_15px_rgba(147,0,10,0.4)] hover:shadow-[0_0_25px_rgba(255,49,49,0.7)] transition-all"
          >
            <span className="material-symbols-outlined text-[16px] animate-bounce">warning</span>
            EMERGENCY EVENT
          </button>
          
        </div>
      </div>

    </div>
  );
}
