import { 
  Vehicle, 
  VehicleType, 
  Intersection, 
  LightColor, 
  DynamicEvent, 
  SimConfig, 
  SimStats 
} from "./types";
import { Sounds } from "./components/Sounds";

export class TrafficEngine {
  public vehicles: Vehicle[] = [];
  public intersections: Intersection[] = [];
  public width: number = 800;
  public height: number = 600;
  public stats: SimStats;
  public config: SimConfig;
  
  // Grid Lines
  public horizontalRoads: number[] = [150, 320, 480]; // Y coordinates of Horizontal Roads
  public verticalRoads: number[] = [180, 420, 660];   // X coordinates of Vertical Roads
  public roadWidth: number = 60; // 30px per lane (2 lanes)
  
  private spawnTimer: number = 0;
  private gameTime: number = 0; // seconds
  private idCounter: number = 0;
  private activeEmergencyResponse: boolean = false;
  private accidentIntersectionId: string | null = null;
  private accidentVehicleId: string | null = null;
  private activeVIPConvoy: boolean = false;
  
  constructor(width: number, height: number, config: SimConfig, stats: SimStats) {
    this.width = width;
    this.height = height;
    this.config = config;
    this.stats = stats;
    this.initIntersections();
  }

  public updateSize(width: number, height: number) {
    this.width = width;
    this.height = height;
    
    // Adjust roads relative to scale
    this.horizontalRoads = [
      Math.round(height * 0.25),
      Math.round(height * 0.52),
      Math.round(height * 0.78)
    ];
    this.verticalRoads = [
      Math.round(width * 0.22),
      Math.round(width * 0.5),
      Math.round(width * 0.78)
    ];
    
    // Re-initialize intersection positions with existing light states preserved
    const savedSignals = new Map<string, any>();
    this.intersections.forEach(inter => {
      if (inter.signal) {
        savedSignals.set(inter.id, inter.signal);
      }
    });

    this.initIntersections();

    // Restore signals
    this.intersections.forEach(inter => {
      const saved = savedSignals.get(inter.id);
      if (saved && inter.signal) {
        inter.signal.eastWest = saved.eastWest;
        inter.signal.northSouth = saved.northSouth;
        inter.signal.timer = saved.timer;
      }
    });
  }

  private initIntersections() {
    this.intersections = [];
    let idx = 0;
    const names = ["A", "B", "C", "D", "E", "F", "G", "H", "I"];
    
    for (let r = 0; r < this.horizontalRoads.length; r++) {
      for (let c = 0; c < this.verticalRoads.length; c++) {
        const y = this.horizontalRoads[r];
        const x = this.verticalRoads[c];
        const id = names[idx++] || `Int_${r}_${c}`;
        
        // Equal distribution of green timings around 12 to 18 seconds
        const greenTime = 12 + Math.floor(Math.random() * 6);
        
        this.intersections.push({
          id,
          x,
          y,
          isRoundabout: id === "E", // Center intersection 'E' is a dynamic roundabout!
          pedestrianCrossing: {
            active: false,
            timer: 0
          },
          signal: id === "E" ? undefined : {
            intersectionId: id,
            eastWest: "GREEN",
            northSouth: "RED",
            timer: greenTime,
            durationGreen: greenTime,
            durationYellow: 3,
            durationRed: greenTime + 3
          },
          manualOverride: false
        });
      }
    }
  }

  public reset(stats: SimStats) {
    this.vehicles = [];
    this.stats = stats;
    this.activeEmergencyResponse = false;
    this.activeVIPConvoy = false;
    this.accidentIntersectionId = null;
    this.accidentVehicleId = null;
    this.initIntersections();
  }

  public getNextNode(currentX: number, currentY: number, heading: "E" | "W" | "S" | "N"): { x: number; y: number; nodeIndex: number } | null {
    // Finds downstream intersection along a direction
    const candidates = this.intersections.map((inter, idx) => ({ inter, idx }));
    let next: typeof candidates[0] | null = null;

    if (heading === "E") {
      // Moving right on Y road. Next intersection is on the same Y horizontal line, with x > currentX.
      const row = candidates.filter(c => Math.abs(c.inter.y - currentY) < 10 && c.inter.x > currentX);
      row.sort((a,b) => a.inter.x - b.inter.x);
      if (row.length > 0) next = row[0];
    } else if (heading === "W") {
      const row = candidates.filter(c => Math.abs(c.inter.y - currentY) < 10 && c.inter.x < currentX);
      row.sort((a,b) => b.inter.x - a.inter.x);
      if (row.length > 0) next = row[0];
    } else if (heading === "S") {
      const col = candidates.filter(c => Math.abs(c.inter.x - currentX) < 10 && c.inter.y > currentY);
      col.sort((a,b) => a.inter.y - b.inter.y);
      if (col.length > 0) next = col[0];
    } else if (heading === "N") {
      const col = candidates.filter(c => Math.abs(c.inter.x - currentX) < 10 && c.inter.y < currentY);
      col.sort((a,b) => b.inter.y - a.inter.y);
      if (col.length > 0) next = col[0];
    }

    if (next) {
      return { x: next.inter.x, y: next.inter.y, nodeIndex: next.idx };
    }
    return null;
  }

  // Spawns a vehicle with appropriate routes based on layouts
  public spawnVehicle(type?: VehicleType, isEmergency: boolean = false) {
    this.idCounter++;
    const vType = type || this.getRandomVehicleType(isEmergency);
    
    // Choose starting edge
    const entryPoints: Array<{ x: number, y: number, dir: "E" | "W" | "S" | "N" }> = [];
    
    // Left edges heading East
    this.horizontalRoads.forEach(y => {
      entryPoints.push({ x: 0, y: y + 15, dir: "E" }); // South lane goes East (+)
    });
    // Right edges heading West
    this.horizontalRoads.forEach(y => {
      entryPoints.push({ x: this.width, y: y - 15, dir: "W" }); // North lane goes West (-)
    });
    // Top edges heading South
    this.verticalRoads.forEach(x => {
      entryPoints.push({ x: x + 15, y: 0, dir: "S" }); // Right lane goes South (+)
    });
    // Bottom edges heading North
    this.verticalRoads.forEach(x => {
      entryPoints.push({ x: x - 15, y: this.height, dir: "N" }); // Left lane goes North (-)
    });

    const entry = entryPoints[Math.floor(Math.random() * entryPoints.length)];
    if (!entry) return;

    // Build Route
    const route: Array<{ x: number; y: number; nodeIndex: number }> = [];
    let currentX = entry.x;
    let currentY = entry.y;
    let currentDir = entry.dir;
    let safetyCounter = 0;

    // Follow a logical sequence through intersections
    while (safetyCounter < 15) {
      const nextNode = this.getNextNode(currentX, currentY, currentDir);
      if (!nextNode) {
        // Run off-screen to finish path
        let exitX = currentX;
        let exitY = currentY;
        if (currentDir === "E") exitX = this.width;
        if (currentDir === "W") exitX = 0;
        if (currentDir === "S") exitY = this.height;
        if (currentDir === "N") exitY = 0;
        route.push({ x: exitX, y: exitY, nodeIndex: -1 });
        break;
      }
      
      route.push(nextNode);
      currentX = nextNode.x;
      currentY = nextNode.y;
      
      // Pivot option at intersections (80% go straight, 20% make turns onto intersecting road)
      const interNode = this.intersections[nextNode.nodeIndex];
      if (interNode && !interNode.isRoundabout && Math.random() < 0.25) {
        if (currentDir === "E" || currentDir === "W") {
          currentDir = Math.random() < 0.5 ? "N" : "S";
          currentY = currentDir === "S" ? interNode.y + 15 : interNode.y - 15;
        } else {
          currentDir = Math.random() < 0.5 ? "E" : "W";
          currentX = currentDir === "E" ? interNode.x + 15 : interNode.x - 15;
        }
      }
      safetyCounter++;
    }

    if (route.length === 0) return;

    // Setup physical attributes based on category
    let maxSpeed = 1.6 + Math.random() * 0.6;
    let width = 14;
    let height = 8;
    let color = "#00D2FF"; // Electric blue default
    let priority = 1;

    switch (vType) {
      case VehicleType.BIKE:
        maxSpeed = 1.0;
        width = 8;
        height = 4;
        color = "#e5ff41"; // Yellow-green
        priority = 1;
        break;
      case VehicleType.BUS:
        maxSpeed = 1.4;
        width = 24;
        height = 10;
        color = "#ff7200"; // Orange
        priority = 2;
        break;
      case VehicleType.TRUCK:
        maxSpeed = 1.2;
        width = 28;
        height = 11;
        color = "#bd53ff"; // Purple
        priority = 2;
        break;
      case VehicleType.AMBULANCE:
        maxSpeed = 2.4;
        width = 18;
        height = 9;
        color = "#ffffff";
        priority = 5;
        break;
      case VehicleType.FIRE_TRUCK:
        maxSpeed = 2.1;
        width = 24;
        height = 10;
        color = "#ff3131"; // Red
        priority = 5;
        break;
      case VehicleType.POLICE:
        maxSpeed = 2.5;
        width = 16;
        height = 8;
        color = "#395eff"; // Deep Blue
        priority = 4;
        break;
    }

    const newVehicle: Vehicle = {
      id: `v_${vType}_${this.idCounter}`,
      type: vType,
      x: entry.x,
      y: entry.y,
      speed: entry.x === 0 || entry.y === 0 ? maxSpeed : 0, 
      maxSpeed,
      width,
      height,
      color,
      route,
      routeIndex: 0,
      targetX: route[0].x,
      targetY: route[0].y,
      priority,
      waitingTime: 0,
      fuelConsumption: 0,
      co2Emission: 0,
      activeSiren: isEmergency,
      angle: currentDir === "E" ? 0 : currentDir === "W" ? Math.PI : currentDir === "S" ? Math.PI/2 : -Math.PI/2,
      stuckTime: 0
    };

    // Check entry point congestion before spawning (prevent collision overlapping)
    const isNodeOccupied = this.vehicles.some(v => Math.hypot(v.x - newVehicle.x, v.y - newVehicle.y) < 35);
    if (!isNodeOccupied) {
      this.vehicles.push(newVehicle);
      if (isEmergency) {
        Sounds.playSiren();
      }
    }
  }

  private getRandomVehicleType(emergencyOnly: boolean = false): VehicleType {
    if (emergencyOnly) {
      const types = [VehicleType.AMBULANCE, VehicleType.FIRE_TRUCK, VehicleType.POLICE];
      return types[Math.floor(Math.random() * types.length)];
    }
    const r = Math.random();
    if (r < 0.60) return VehicleType.CAR;
    if (r < 0.72) return VehicleType.BIKE;
    if (r < 0.82) return VehicleType.BUS;
    if (r < 0.90) return VehicleType.TRUCK;
    if (r < 0.94) return VehicleType.POLICE;
    if (r < 0.97) return VehicleType.AMBULANCE;
    return VehicleType.FIRE_TRUCK;
  }

  // Core update cycle (triggered on interval or requestAnimationFrame)
  public update(dt: number) {
    const ticks = this.config.speedMultiplier;
    
    for (let t = 0; t < ticks; t++) {
      this.gameTime += dt;
      this.updateSignals(dt);
      this.updateVehicles(dt);
      this.spawnManager(dt);
      this.aiDecisionCycle();
      this.recalculateStats();
    }
  }

  private spawnManager(dt: number) {
    this.spawnTimer += dt;
    
    // Dynamic spawn interval based on density
    let rateSec = 1.8; // Medium
    if (this.config.densityLevel === "LOW") rateSec = 3.5;
    if (this.config.densityLevel === "HIGH") rateSec = 1.0;
    if (this.config.densityLevel === "EXTREME") rateSec = 0.5;

    // Rain reduces spawns slightly, vip escorts lock pathways
    if (this.config.activeEvent === DynamicEvent.HEAVY_RAIN) {
      rateSec *= 1.3;
    }

    if (this.spawnTimer >= rateSec) {
      this.spawnTimer = 0;
      this.spawnVehicle();
    }
  }

  private updateSignals(dt: number) {
    this.intersections.forEach(inter => {
      const sig = inter.signal;
      if (!sig || inter.manualOverride) return;

      sig.timer -= dt;
      if (sig.timer <= 0) {
        // Toggle Lights cycle: EW GREEN -> EW YELLOW -> NS GREEN -> NS YELLOW -> Repeat
        if (sig.eastWest === "GREEN") {
          sig.eastWest = "YELLOW";
          sig.timer = sig.durationYellow;
        } else if (sig.eastWest === "YELLOW") {
          sig.eastWest = "RED";
          sig.northSouth = "GREEN";
          sig.timer = sig.durationGreen;
          if (!this.config.muteSounds) Sounds.playSignalChange();
        } else if (sig.northSouth === "GREEN") {
          sig.northSouth = "YELLOW";
          sig.timer = sig.durationYellow;
        } else if (sig.northSouth === "YELLOW") {
          sig.northSouth = "RED";
          sig.eastWest = "GREEN";
          sig.timer = sig.durationGreen;
          if (!this.config.muteSounds) Sounds.playSignalChange();
        }
      }

      // Handle Pedestrian Crossing active cooldowns
      if (inter.pedestrianCrossing && inter.pedestrianCrossing.active) {
        inter.pedestrianCrossing.timer -= dt;
        if (inter.pedestrianCrossing.timer <= 0) {
          inter.pedestrianCrossing.active = false;
        }
      } else if (inter.pedestrianCrossing && Math.random() < 0.001) {
        inter.pedestrianCrossing.active = true;
        inter.pedestrianCrossing.timer = 5.0; // 5s cross
      }
    });
  }

  // Trigger manual override for traffic lights
  public toggleLightManual(interId: string, side: "EW" | "NS") {
    const inter = this.intersections.find(i => i.id === interId);
    if (!inter || !inter.signal) return;
    
    inter.manualOverride = true;
    Sounds.playClick();
    
    if (side === "EW") {
      if (inter.signal.eastWest === "GREEN") {
        inter.signal.eastWest = "RED";
        inter.signal.northSouth = "GREEN";
      } else {
        inter.signal.eastWest = "GREEN";
        inter.signal.northSouth = "RED";
      }
    } else {
      if (inter.signal.northSouth === "GREEN") {
        inter.signal.northSouth = "RED";
        inter.signal.eastWest = "GREEN";
      } else {
        inter.signal.northSouth = "GREEN";
        inter.signal.eastWest = "RED";
      }
    }
    inter.signal.timer = 15; // Set some solid duration override
  }

  // Restore automated control
  public restoreLightAuto(interId: string) {
    const inter = this.intersections.find(i => i.id === interId);
    if (inter) {
      inter.manualOverride = false;
      if (inter.signal) {
        inter.signal.timer = inter.signal.durationGreen;
        inter.signal.eastWest = "GREEN";
        inter.signal.northSouth = "RED";
      }
    }
  }

  private updateVehicles(dt: number) {
    const activeAccidentEvent = this.config.activeEvent === DynamicEvent.ACCIDENT;
    
    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      const v = this.vehicles[i];
      
      // 1. Pathfinding navigation check
      const dx = v.targetX - v.x;
      const dy = v.targetY - v.y;
      const distToTarget = Math.hypot(dx, dy);

      if (distToTarget < 5) {
        // Move to next route node
        v.routeIndex++;
        if (v.routeIndex >= v.route.length) {
          // Reached destination! Exit screen, clean up.
          this.vehicles.splice(i, 1);
          this.stats.score += v.priority === 5 ? 15 : 5; // Extra score for clearing emergencies
          continue;
        } else {
          const next = v.route[v.routeIndex];
          v.targetX = next.x;
          v.targetY = next.y;
        }
      }

      // 2. Compute Heading Angle
      const targetAngle = Math.atan2(v.targetY - v.y, v.targetX - v.x);
      // Smooth angle interpolation
      let diff = targetAngle - v.angle;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      v.angle += diff * 0.15;

      // 3. Collision avoidance and stopping logic (Accident, Red Light, Vehicle Ahead)
      let desiredSpeed = v.maxSpeed;
      if (this.config.activeEvent === DynamicEvent.HEAVY_RAIN) {
        desiredSpeed *= 0.7; // Slow down in heavy rain
      }

      let isStopped = false;

      // Check traffic lights ahead
      const nextNode = v.route[v.routeIndex];
      if (nextNode && nextNode.nodeIndex >= 0) {
        const inter = this.intersections[nextNode.nodeIndex];
        
        // Stop line buffer
        const distToInterCenter = Math.hypot(inter.x - v.x, inter.y - v.y);
        
        if (distToInterCenter > 15 && distToInterCenter < 50) {
          if (inter.signal) {
            const headingEastWest = Math.abs(Math.cos(v.angle)) > 0.7;
            const lightColor = headingEastWest ? inter.signal.eastWest : inter.signal.northSouth;
            const isManualOverrideEW = inter.manualOverride;

            // Wait, emergency vehicles can blow through red lights if activeSiren is on!
            const bypassSignal = v.activeSiren;

            if (!bypassSignal) {
              if (lightColor === "RED" || lightColor === "YELLOW") {
                desiredSpeed = 0;
                isStopped = true;
              }
            }
          }
          
          // Stop for pedestrian crossings
          if (inter.pedestrianCrossing && inter.pedestrianCrossing.active) {
            desiredSpeed = 0;
            isStopped = true;
          }
        }
      }

      // Avoid vehicles directly ahead
      for (const other of this.vehicles) {
        if (other.id === v.id) continue;
        
        const cdx = other.x - v.x;
        const cdy = other.y - v.y;
        const targetAngleToOther = Math.atan2(cdy, cdx);
        const headingDifference = Math.abs(targetAngleToOther - v.angle);
        
        // If other car is in our line of sight/heading
        if (headingDifference < 0.4) {
          const directDist = Math.hypot(cdx, cdy);
          // Safe gap depends on speed
          const safeGap = v.width + other.width / 2 + v.speed * 8 + 8;
          
          if (directDist < safeGap) {
            if (directDist < 12) {
              desiredSpeed = 0;
              isStopped = true;
            } else {
              desiredSpeed = Math.min(desiredSpeed, other.speed * 0.85);
            }
          }
        }
      }

      // Dynamic Event: Roadblocks / Construction
      if (this.config.activeEvent === DynamicEvent.CONSTRUCTION) {
        // Place a mock roadblock at center intersection 'E' EW lane
        const center = this.intersections.find(inter => inter.id === "E");
        if (center) {
          const distToCenter = Math.hypot(center.x - v.x, center.y - v.y);
          const headingEastWest = Math.abs(Math.cos(v.angle)) > 0.7;
          if (headingEastWest && distToCenter > 15 && distToCenter < 60) {
            desiredSpeed = 0.2; // Slow crawl
          }
        }
      }

      // Sudden Accident Event simulation
      if (activeAccidentEvent && v.id === this.accidentVehicleId) {
        desiredSpeed = 0; // Completely stalled!
        isStopped = true;
      }

      // Smooth acceleration / deceleration physics
      if (v.speed < desiredSpeed) {
        v.speed = Math.min(v.speed + 0.1, desiredSpeed);
      } else if (v.speed > desiredSpeed) {
        v.speed = Math.max(v.speed - 0.2, desiredSpeed);
      }

      // 4. Update coordinates
      v.x += Math.cos(v.angle) * v.speed;
      v.y += Math.sin(v.angle) * v.speed;

      // 5. Statistics integration
      if (isStopped || v.speed < 0.1) {
        v.waitingTime += dt;
        v.stuckTime += dt;
        // High fuel consumption idling
        v.fuelConsumption += 0.008 * dt;
      } else {
        v.stuckTime = 0;
        // Fuel consumption relative to vehicle size/type & speed
        let fuelRate = 0.015;
        if (v.type === VehicleType.TRUCK) fuelRate = 0.045;
        if (v.type === VehicleType.BUS) fuelRate = 0.035;
        if (v.type === VehicleType.BIKE) fuelRate = 0.003;
        
        v.fuelConsumption += fuelRate * v.speed * dt;
      }
      
      // Carbon conversion standard: 2.3kg CO2 per Liter
      v.co2Emission = v.fuelConsumption * 2.3;
      
      // Spawn emergency relief for accident
      if (activeAccidentEvent && this.accidentVehicleId && v.stuckTime > 12 && !this.activeEmergencyResponse) {
        this.triggerEmergencySiren();
      }
    }
  }

  // Active AI Controller logic
  private aiDecisionCycle() {
    if (!this.config.aiControllerEnabled) return;

    // Run AI decision optimization every second
    if (Math.round(this.gameTime * 10) % 10 === 0) {
      this.intersections.forEach(inter => {
        const sig = inter.signal;
        if (!sig || inter.manualOverride) return;

        // 1. Detect queue counts along horizontal vs vertical lanes
        // Eastbound vehicles have headingEastWest = true, Westbound = true
        let hwCount = 0;
        let nsCount = 0;
        let emergencyApproachingHW = false;
        let emergencyApproachingNS = false;

        this.vehicles.forEach(v => {
          const dist = Math.hypot(inter.x - v.x, inter.y - v.y);
          if (dist < 120) {
            const headingEastWest = Math.abs(Math.cos(v.angle)) > 0.7;
            if (headingEastWest) {
              hwCount++;
              if (v.activeSiren) emergencyApproachingHW = true;
            } else {
              nsCount++;
              if (v.activeSiren) emergencyApproachingNS = true;
            }
          }
        });

        // 2. High-priority Emergency override!
        if (emergencyApproachingHW && sig.eastWest !== "GREEN") {
          sig.eastWest = "GREEN";
          sig.northSouth = "RED";
          sig.timer = 10; // Keep green to let emergency vehicle pass
          return;
        }
        if (emergencyApproachingNS && sig.northSouth !== "GREEN") {
          sig.northSouth = "GREEN";
          sig.eastWest = "RED";
          sig.timer = 10;
          return;
        }

        // 3. Congestion balancing
        // If horizontal queue is 3x larger than vertical queue, switch or expand timings!
        if (hwCount > nsCount + 3 && sig.eastWest === "RED" && sig.timer > 3) {
          // Adjust signal EW green early
          sig.eastWest = "GREEN";
          sig.northSouth = "RED";
          sig.timer = 15;
        } else if (nsCount > hwCount + 3 && sig.northSouth === "RED" && sig.timer > 3) {
          sig.northSouth = "GREEN";
          sig.eastWest = "RED";
          sig.timer = 15;
        }
      });
    }
  }

  // Generate an emergency siren dispatch
  public triggerEmergencySiren() {
    if (this.activeEmergencyResponse) return;
    this.activeEmergencyResponse = true;
    
    // Spawn an Emergency dispatch vehicle at bottom edge heading north
    const entryX = this.verticalRoads[0] - 15; 
    const entryY = this.height;
    this.spawnVehicle(VehicleType.POLICE, true);
    
    // Alert HUD status
    this.stats.emergencyResponseTime = 5; // Start timer tracking
  }

  // Trigger accident event (creates blocked sector)
  public triggerAccident() {
    if (this.vehicles.length === 0) {
      this.spawnVehicle(VehicleType.CAR);
    }
    
    // Random vehicle becomes stalled accident target
    const targetIdx = Math.floor(Math.random() * this.vehicles.length);
    const target = this.vehicles[targetIdx];
    if (target) {
      this.accidentVehicleId = target.id;
      this.stats.accidentCount++;
      this.stats.score = Math.max(0, this.stats.score - 50); // Score penalty
      
      // Force siren response
      setTimeout(() => {
        this.triggerEmergencySiren();
      }, 1500);
    }
  }

  // Clear active accident manually
  public clearAccident() {
    this.accidentVehicleId = null;
    this.activeEmergencyResponse = false;
    this.stats.score += 80; // Reward clearance
  }

  private recalculateStats() {
    if (this.vehicles.length === 0) {
      this.stats.activeVehicles = 0;
      this.stats.congestionPercentage = 0;
      this.stats.signalEfficiency = 100;
      return;
    }

    // Accumulate metrics
    let stuckCount = 0;
    let totalWait = 0;
    let totalFuel = 0;
    let totalCO2 = 0;

    this.vehicles.forEach(v => {
      totalWait += v.waitingTime;
      totalFuel += v.fuelConsumption;
      totalCO2 += v.co2Emission;
      if (v.speed < 0.2) stuckCount++;
    });

    this.stats.activeVehicles = this.vehicles.length;
    this.stats.avgWaitingTime = totalWait / this.vehicles.length;
    
    // Calculate congestion factor out of 100%
    this.stats.congestionPercentage = Math.round((stuckCount / this.vehicles.length) * 100);
    
    // Optimize signal rate
    let activeManualCount = this.intersections.filter(i => i.manualOverride).length;
    this.stats.signalEfficiency = Math.max(0, 100 - activeManualCount * 8 - (this.stats.congestionPercentage * 0.4));
    
    this.stats.fuelConsumption += totalFuel * 0.001; // Scale nicely
    this.stats.co2Emissions += totalCO2 * 0.001;
    
    // Smooth emergency response time counting
    if (this.activeEmergencyResponse) {
      this.stats.emergencyResponseTime += 0.02;
    }

    // Base score builds on high signal efficiency and low wait times
    if (this.stats.congestionPercentage < 20) {
      this.stats.score += 0.01;
    } else if (this.stats.congestionPercentage > 60) {
      this.stats.score = Math.max(0, this.stats.score - 0.02);
    }
  }
}
