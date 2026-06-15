export enum VehicleType {
  CAR = "CAR",
  BIKE = "BIKE",
  BUS = "BUS",
  TRUCK = "TRUCK",
  AMBULANCE = "AMBULANCE",
  FIRE_TRUCK = "FIRE_TRUCK",
  POLICE = "POLICE"
}

export interface Vehicle {
  id: string;
  type: VehicleType;
  x: number;
  y: number;
  speed: number;
  maxSpeed: number;
  width: number;
  height: number;
  color: string;
  
  // Navigation
  route: Array<{ x: number; y: number; nodeIndex: number }>;
  routeIndex: number;
  targetX: number;
  targetY: number;
  
  // Telemetry
  priority: number; // Highest for Emergency vehicles
  waitingTime: number; // accumulated time stopped (seconds)
  fuelConsumption: number; // liters accumulated
  co2Emission: number; // kg accumulated
  activeSiren?: boolean;
  angle: number;
  stuckTime: number; // seconds stuck in one position
}

export type LightColor = "RED" | "YELLOW" | "GREEN";

export interface TrafficSignal {
  intersectionId: string;
  eastWest: LightColor;
  northSouth: LightColor;
  timer: number; // seconds remaining in current state
  durationGreen: number;
  durationYellow: number;
  durationRed: number;
}

export interface Intersection {
  id: string;
  x: number; // pixel center x
  y: number; // pixel center y
  isRoundabout?: boolean;
  pedestrianCrossing?: {
    active: boolean;
    timer: number;
  };
  signal?: TrafficSignal;
  manualOverride?: boolean;
}

export interface RoadSegment {
  id: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  lanes: number;
  isEmergencyLane?: boolean;
}

export enum DynamicEvent {
  ACCIDENT = "ACCIDENT",
  ROADBLOCK = "ROADBLOCK",
  HEAVY_RAIN = "HEAVY_RAIN",
  CONSTRUCTION = "CONSTRUCTION",
  VIP_CONVOY = "VIP_CONVOY",
  EMERGENCY = "EMERGENCY",
  NONE = "NONE"
}

export interface LeaderboardEntry {
  playerName: string;
  score: number;
  highestLevel: number;
  mode: string;
  date: string;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  icon: string;
  dateUnlocked?: string;
}

export type ActiveTab = "SIMULATE" | "STATS" | "MODES" | "LEADERBOARD" | "HOME";

export enum GameSubMode {
  CAREER = "CAREER",
  SANDBOX = "SANDBOX",
  CHALLENGE_RUSH = "CHALLENGE_RUSH",
  CHALLENGE_EMERGENCY = "CHALLENGE_EMERGENCY",
  CHALLENGE_ACCIDENT = "CHALLENGE_ACCIDENT",
  CHALLENGE_FESTIVAL = "CHALLENGE_FESTIVAL"
}

export interface SimConfig {
  spawnRate: number; // spawn probability per frame (0 to 1)
  speedMultiplier: number; // 1, 2, 5
  aiControllerEnabled: boolean;
  densityLevel: "LOW" | "MEDIUM" | "HIGH" | "EXTREME";
  activeEvent: DynamicEvent;
  eventDescription: string;
  muteSounds: boolean;
}

export interface SimStats {
  activeVehicles: number;
  avgWaitingTime: number; // seconds
  congestionPercentage: number; // 0 to 100
  signalEfficiency: number; // 0 to 100
  fuelConsumption: number; // Liters
  co2Emissions: number; // kg
  accidentCount: number;
  emergencyResponseTime: number; // seconds to clear emergencies
  score: number;
  budget: number;
  population: number;
}
