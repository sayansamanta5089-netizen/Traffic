import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Middleware for JSON
app.use(express.json());

// Initialize Gemini Client
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;

if (apiKey && apiKey !== "MY_GEMINI_API_KEY") {
  ai = new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
} else {
  console.warn("GEMINI_API_KEY is not defined or is placeholder. AI Advisor mock responses will be used.");
}

// REST API logic
app.get("/api/health", (req, res) => {
  res.json({ status: "online", time: new Date().toISOString() });
});

app.post("/api/advisor", async (req, res) => {
  const { stats, config, query } = req.body;
  
  if (!ai) {
    // Graceful fallback with high-quality mock recommendations if API Key is not set or valid
    return res.json({
      alerts: [
        "Grid load is elevated near Intersection B.",
        "Emergency response times can be optimized by activating AI mode."
      ],
      plan: "AI Advisor is operating in standalone offline mode. Ensure GEMINI_API_KEY is attached in AI Studio Secrets menu to activate intelligent real-time LLM suggestions! Recommendations: Use manual override on active congestion hotspots during heavy rain, and avoid blocking critical rounds.",
      optimization: "Intersection B EW 30s, NS 18s. Place a roundabout at Intersection C to smooth heavy truck turns.",
      recommendation: "Activate Career Level 3 to test VIP emergency convoy routes."
    });
  }

  try {
    const promptText = `
    Analyze this real-time city traffic telemetry and provide immediate optimization insights.
    
    METRICS:
    - Active Vehicles: ${stats.activeVehicles}
    - Avg Waiting Time: ${stats.avgWaitingTime.toFixed(1)} seconds
    - Congestion Level: ${stats.congestionPercentage.toFixed(1)}%
    - Intersection Signal Efficiency: ${stats.signalEfficiency.toFixed(1)}%
    - Accumulated Fuel Consumption: ${stats.fuelConsumption.toFixed(0)} Liters
    - CO2 Released: ${stats.co2Emissions.toFixed(1)} kg
    - Accident Count: ${stats.accidentCount}
    - Emergency Response Time: ${stats.emergencyResponseTime}s
    - Score: ${stats.score}
    - Budget: $${stats.budget.toLocaleString()}
    - Population: ${stats.population.toLocaleString()}
    
    SETTINGS & INFRASTRUCTURE:
    - Traffic Density: ${config.densityLevel}
    - AI Controller Enabled: ${config.aiControllerEnabled ? "YES" : "NO"}
    - Speed Multiplier: ${config.speedMultiplier}x
    - Active Dynamic Event: ${config.activeEvent} (Description: ${config.eventDescription})
    
    USER QUESTION/CONTEXT:
    "${query || "Please analyze my currently running infrastructure and give me a smart city grid management strategy."}"
    
    You must return a raw JSON object conforming EXACTLY to this schema:
    {
      "alerts": ["string descriptions of top critical issues", "additional issue"],
      "plan": "Detailed markdown explanation of the optimization plans and why they matter",
      "optimization": "Specific signal timings or placement tips (e.g. 'EW Green 30s, NS 15s at Intersection A')",
      "recommendation": "The recommended game mode action (e.g. 'Activate Sandbox and install Emergency Lanes')"
    }
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: promptText,
      config: {
        systemInstruction: "You are the Traffic Management Commander, a smart city AI advisor. You output highly analytical, professional, and strategic feedback to solve urban planning backups, gridlock, pollution issues, and response times. You strictly return JSON formatted text.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            alerts: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "High priority alerts detailing current grid failures."
            },
            plan: {
              type: Type.STRING,
              description: "A comprehensive strategy plan breakdown in elegant markdown."
            },
            optimization: {
              type: Type.STRING,
              description: "Concrete traffic light timing or structural alignment modifications."
            },
            recommendation: {
              type: Type.STRING,
              description: "The ideal immediate operational choice/direction."
            }
          },
          required: ["alerts", "plan", "optimization", "recommendation"]
        }
      }
    });

    const text = response.text || "{}";
    const data = JSON.parse(text);
    res.json(data);
  } catch (error: any) {
    console.error("Gemini Advisor API Error:", error);
    res.status(500).json({
      error: "Failed to gather Gemini advice.",
      details: error.message,
      alerts: ["System anomaly in AI Core module."],
      plan: "Our connection to the cloud optimizer was interrupted momentarily. Recommendations: manually set signals to clear congested rows, triggers emergency lane pathways.",
      optimization: "Intersection EW Green 25s, NS 15s.",
      recommendation: "Engage Career Mode optimization steps."
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server booted successfully. Port ingress mapped on: http://localhost:${PORT}`);
  });
}

startServer();
