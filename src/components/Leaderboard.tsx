import React, { useState, useEffect } from "react";
import { LeaderboardEntry } from "../types";
import { Sounds } from "./Sounds";

interface LeaderboardProps {
  score: number;
  currentMode: string;
}

export default function Leaderboard({ score, currentMode }: LeaderboardProps) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [playerName, setPlayerName] = useState("");
  const [submitted, setSubmitted] = useState(false);

  // Load from localStorage on build
  useEffect(() => {
    const raw = localStorage.getItem("traffic_ops_leaderboard");
    if (raw) {
      try {
        setEntries(JSON.parse(raw));
      } catch (e) {
        console.error("Failed to parse leaderboard", e);
      }
    } else {
      // Seed initial dummy records
      const seeds: LeaderboardEntry[] = [
        { playerName: "Commander_Alpha", score: 950, highestLevel: 3, mode: "Career", date: "2026-06-12" },
        { playerName: "GridMasterX", score: 720, highestLevel: 2, mode: "Sandbox", date: "2026-05-30" },
        { playerName: "EcoPlanner", score: 580, highestLevel: 1, mode: "Challenge", date: "2026-06-05" },
        { playerName: "ZeroTraffic", score: 410, highestLevel: 1, mode: "Sandbox", date: "2024-11-20" },
      ];
      localStorage.setItem("traffic_ops_leaderboard", JSON.stringify(seeds));
      setEntries(seeds);
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerName.trim()) return;

    Sounds.playAchievement();

    const newEntry: LeaderboardEntry = {
      playerName: playerName.trim(),
      score: Math.round(score),
      highestLevel: currentMode === "CAREER" ? 3 : 1,
      mode: currentMode,
      date: new Date().toISOString().split("T")[0]
    };

    const updated = [...entries, newEntry];
    // Sort descending by score, take top 10
    updated.sort((a, b) => b.score - a.score);
    const top10 = updated.slice(0, 10);

    localStorage.setItem("traffic_ops_leaderboard", JSON.stringify(top10));
    setEntries(top10);
    setSubmitted(true);
  };

  return (
    <div className="bg-surface-container/30 backdrop-blur-md rounded-xl border border-white/10 p-stack-lg max-w-2xl mx-auto space-y-stack-lg text-on-surface">
      <div className="flex justify-between items-center border-b border-white/5 pb-2">
        <div className="flex items-center gap-3">
          <span className="material-symbols-outlined text-primary-container text-2xl">emoji_events</span>
          <div>
            <h2 className="font-headline-sm text-lg text-on-surface">LEADERBOARD_REGISTRY</h2>
            <p className="text-[11px] text-on-surface-variant font-mono">Top Municipal Infrastructure Commanders</p>
          </div>
        </div>
      </div>

      {score > 0 && !submitted && (
        <form onSubmit={handleSubmit} className="bg-primary-container/10 border border-primary-container/20 rounded-xl p-stack-md space-y-stack-sm">
          <span className="font-label-caps text-label-caps text-primary-container block tracking-widest font-bold">
            NEW COMMAND RECORD DETECTED!
          </span>
          <p className="text-xs text-on-surface-variant leading-relaxed">
            Your current operation cleared with a score of <span className="text-secondary-fixed font-bold">{Math.round(score)}</span>. Save your record:
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              value={playerName}
              onChange={e => setPlayerName(e.target.value)}
              placeholder="ENTER OPERATOR CALLSIGN"
              maxLength={18}
              className="flex-1 bg-surface-container px-3 py-2 rounded border border-white/10 text-xs font-mono tracking-widest text-primary focus:outline-none"
            />
            <button
              type="submit"
              className="bg-primary-container text-on-primary-fixed px-5 py-2 rounded text-xs font-label-caps font-bold hover:bg-white transition-all cursor-pointer"
            >
              COMMIT RECORD
            </button>
          </div>
        </form>
      )}

      {/* Ranks list */}
      <div className="space-y-2">
        <div className="grid grid-cols-12 text-[10px] font-label-caps font-mono text-outline border-b border-white/5 pb-1 p-1">
          <span className="col-span-1">RANK</span>
          <span className="col-span-5">OPERATOR SYSTEM</span>
          <span className="col-span-2 text-center">MODE</span>
          <span className="col-span-2 text-center">DEC LEVEL</span>
          <span className="col-span-2 text-right">SCORE</span>
        </div>

        {entries.map((entry, idx) => {
          const isMe = entry.playerName === playerName && submitted;
          let rankColor = "text-outline";
          if (idx === 0) rankColor = "text-yellow-400";
          if (idx === 1) rankColor = "text-slate-300";
          if (idx === 2) rankColor = "text-amber-600";

          return (
            <div
              key={idx}
              className={`grid grid-cols-12 text-xs font-mono p-2 rounded transition-colors ${
                isMe ? "bg-primary-container/15 text-white" : "hover:bg-white/5 text-on-surface-variant"
              }`}
            >
              <span className={`col-span-1 font-bold ${rankColor}`}>{idx + 1}</span>
              <span className="col-span-5 truncate text-on-surface hover:text-primary-container transition-colors font-semibold">
                {entry.playerName}
              </span>
              <span className="col-span-2 text-center text-[10px] bg-white/5 rounded border border-white/5 uppercase py-0.5 self-center">
                {entry.mode}
              </span>
              <span className="col-span-2 text-center">{entry.highestLevel}</span>
              <span className="col-span-2 text-right font-bold text-secondary-fixed text-sm">
                {entry.score}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
