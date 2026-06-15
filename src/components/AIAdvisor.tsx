import React, { useState } from "react";
import { SimStats, SimConfig } from "../types";
import { Sounds } from "./Sounds";

interface AIAdvisorProps {
  stats: SimStats;
  config: SimConfig;
}

export default function AIAdvisor({ stats, config }: AIAdvisorProps) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<{
    alerts: string[];
    plan: string;
    optimization: string;
    recommendation: string;
  } | null>(null);

  const presets = [
    { label: "Optimal Signal Timings", query: "Optimize the horizontal and vertical green timings for peak load." },
    { label: "Resolve Rainy Congestion", query: "What safety protocols should the AI trigger for heavy rains to decrease fuel and CO2?" },
    { label: "Emergency Siren Routing", query: "How do we prioritize ambulances and emergency response times across the center grid?" }
  ];

  const handleQuery = async (searchQuery: string) => {
    Sounds.playClick();
    setLoading(true);
    try {
      const res = await fetch("/api/advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stats,
          config,
          query: searchQuery
        })
      });
      const data = await res.json();
      setResponse(data);
    } catch (e) {
      console.error("Failed to fetch advice", e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-surface-container/30 backdrop-blur-md rounded-xl border border-white/10 p-stack-lg max-w-4xl mx-auto space-y-stack-md text-on-surface">
      <div className="flex items-center gap-3 border-b border-white/5 pb-2">
        <span className="material-symbols-outlined text-primary-container text-2xl">psychology</span>
        <div>
          <h2 className="font-headline-sm text-lg text-on-surface">COGNITIVE_CITY_ADVISOR</h2>
          <p className="text-[11px] text-on-surface-variant font-mono">Gemini-Powered Infrastructure Optimization Core</p>
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs text-outline font-label-caps">SELECT AN OPTIMIZATION PRESET</p>
        <div className="flex flex-wrap gap-2">
          {presets.map((p, idx) => (
            <button
              key={idx}
              onClick={() => handleQuery(p.query)}
              disabled={loading}
              className="bg-surface-container-high hover:bg-primary-container hover:text-on-primary-fixed border border-white/5 text-[11px] font-label-caps px-3 py-2 rounded-lg cursor-pointer transition-all disabled:opacity-40"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Ask Traffic Core (e.g. 'How to lower CO2 total footprint?')"
          className="flex-1 bg-surface-container-low px-4 py-3 rounded-lg border border-white/5 text-sm text-on-surface focus:outline-none focus:border-primary-container"
          onKeyDown={e => {
            if (e.key === "Enter" && query.trim()) handleQuery(query);
          }}
        />
        <button
          onClick={() => query.trim() && handleQuery(query)}
          disabled={loading || !query.trim()}
          className="bg-primary-container text-on-primary text-xs font-label-caps px-5 py-3 rounded-lg font-bold transition-all hover:bg-white cursor-pointer disabled:opacity-50"
        >
          {loading ? "COGNITIZING..." : "QUERY"}
        </button>
      </div>

      {loading && (
        <div className="bg-white/5 p-stack-lg rounded-xl border border-white/5 animate-pulse flex flex-col items-center justify-center gap-2 text-center">
          <span className="material-symbols-outlined text-primary-container text-3xl animate-spin">cyclone</span>
          <p className="text-xs text-outline font-label-caps tracking-widest mt-2">STREAMING OPTIMIZATION INSIGHTS...</p>
        </div>
      )}

      {response && !loading && (
        <div className="space-y-stack-md transition-all duration-300">
          
          {/* Alerts row */}
          {response.alerts && response.alerts.length > 0 && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-stack-md">
              <span className="font-label-caps text-[10px] text-red-500 block mb-2 font-bold uppercase tracking-wider">
                CRITICAL WARNING RADAR
              </span>
              <ul className="list-disc list-inside text-[12px] text-on-surface/90 space-y-1">
                {response.alerts.map((al, idx) => (
                  <li key={idx} className="leading-relaxed">{al}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Strategy Details Block */}
          <div className="bg-[#101014] rounded-xl border border-white/5 p-stack-md space-y-2">
            <span className="font-label-caps text-[10px] text-primary-container block border-b border-white/5 pb-1 uppercase font-bold tracking-wider">
              COMMAND STRATEGY BLUEPRINT
            </span>
            <div className="text-xs text-on-surface-variant leading-relaxed font-body-md whitespace-pre-wrap">
              {response.plan}
            </div>
          </div>

          {/* Settings tweak recommendations */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-stack-md">
            
            <div className="bg-surface-container-lowest/80 p-struct-md p-stack-md rounded-xl border border-white/5">
              <span className="font-label-caps text-[9px] text-secondary-fixed block mb-1 font-bold">
                SUGGESTED SIGNAL TIMINGS
              </span>
              <p className="font-data-display text-sm text-secondary-container">
                {response.optimization || "Timings optimal."}
              </p>
            </div>

            <div className="bg-surface-container-lowest/80 p-struct-md p-stack-md rounded-xl border border-white/5">
              <span className="font-label-caps text-[9px] text-primary block mb-1 font-bold">
                RECOMMENDED ACTION
              </span>
              <p className="font-data-display text-sm text-primary">
                {response.recommendation || "Activate Sandbox editing."}
              </p>
            </div>

          </div>

        </div>
      )}
    </div>
  );
}
