/**
 * RentSafe Goa - Backend Telematics & Emergency Dispatch Server
 * Standalone HTTP & Realtime Streaming Server (Zero-Dependency)
 */

const http = require("http");
const fs = require("fs");
const path = require("path");
const url = require("url");

const { VEHICLES, HOSPITALS, GEOFENCES } = require("./engine/mockData");
const { evaluateGeofences, findNearestHospital } = require("./engine/geofence");
const { 
  detectCrashImpact, 
  computeSafetyScore, 
  recordBlackboxPoint, 
  getBlackboxHistory,
  seedInitialBlackbox,
  calculateGForceMagnitude
} = require("./engine/telematics");

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, "public");

// In-Memory Database State
let state = {
  vehicles: JSON.parse(JSON.stringify(VEHICLES)),
  hospitals: HOSPITALS,
  geofences: GEOFENCES,
  incidents: [
    {
      id: "INC-2026-891",
      vehicleId: "RS-GOA-104",
      plate: "GA-03-Z-7711",
      type: "CRASH_SOS",
      severity: "CRITICAL",
      timestamp: new Date(Date.now() - 4 * 60 * 1000).toISOString(),
      location: { lat: 15.5030, lng: 73.8340, address: "NH66 Mandovi River Bridge Approach" },
      gForce: 4.85,
      impactSpeed: 54,
      renterName: "Priya Nair",
      phone: "+91 97411 99018",
      bloodGroup: "AB+",
      hospitalAssigned: "Goa Medical College & Hospital (GMC), Bambolim",
      status: "DISPATCHED_108",
      etaMins: 5
    },
    {
      id: "INC-2026-890",
      vehicleId: "RS-GOA-103",
      plate: "GA-01-E-3309",
      type: "GEOFENCE_BREACH",
      severity: "HIGH",
      timestamp: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
      location: { lat: 15.5435, lng: 73.7550, address: "Calangute Beachfront Sands" },
      zone: "Calangute - Baga Beachfront Sands",
      penaltyFine: 5000,
      renterName: "Vikram Malhotra",
      status: "POLICE_ALERTED"
    }
  ],
  activeSos: {
    vehicleId: "RS-GOA-104",
    incidentId: "INC-2026-891",
    status: "DISPATCHED",
    countdownSeconds: 0,
    timestamp: new Date().toISOString(),
    hospital: HOSPITALS[0]
  }
};

// Seed initial blackbox data for all vehicles
state.vehicles.forEach(v => seedInitialBlackbox(v));

// Active SSE Client Connections
const sseClients = new Set();

function broadcastSSE(eventType, data) {
  const payload = `event: ${eventType}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const client of sseClients) {
    client.write(payload);
  }
}

// Background simulation ticker
setInterval(() => {
  state.vehicles.forEach(vehicle => {
    if (vehicle.status === "CRASH_SOS" || vehicle.status === "PARKED") return;

    // Small random movement
    const latDelta = (Math.random() - 0.5) * 0.0003;
    const lngDelta = (Math.random() - 0.5) * 0.0003;
    vehicle.currentLocation.lat += latDelta;
    vehicle.currentLocation.lng += lngDelta;

    const speedJitter = (Math.random() - 0.5) * 3;
    vehicle.telemetry.speed = Math.max(15, Math.min(80, Math.round(vehicle.telemetry.speed + speedJitter)));
    vehicle.telemetry.lastUpdated = new Date().toISOString();

    const gx = (Math.random() - 0.5) * 0.2;
    const gy = (Math.random() - 0.5) * 0.2;
    const gz = 1.0 + (Math.random() - 0.5) * 0.1;
    vehicle.telemetry.gx = parseFloat(gx.toFixed(2));
    vehicle.telemetry.gy = parseFloat(gy.toFixed(2));
    vehicle.telemetry.gz = parseFloat(gz.toFixed(2));
    vehicle.telemetry.gForce = calculateGForceMagnitude(gx, gy, gz);

    const violations = evaluateGeofences(
      vehicle.currentLocation.lat,
      vehicle.currentLocation.lng,
      vehicle.telemetry.speed,
      state.geofences
    );

    if (violations.length > 0) {
      const v = violations[0];
      if (v.isProhibited) {
        vehicle.status = "GEOFENCE_BREACH";
      } else if (v.isOverspeeding) {
        vehicle.status = "SPEEDING";
      }
    } else if (vehicle.status !== "ACTIVE") {
      vehicle.status = "ACTIVE";
    }

    recordBlackboxPoint(vehicle.id, {
      speed: vehicle.telemetry.speed,
      gx: vehicle.telemetry.gx,
      gy: vehicle.telemetry.gy,
      gz: vehicle.telemetry.gz,
      gForce: vehicle.telemetry.gForce,
      tiltAngle: vehicle.telemetry.tiltAngle,
      lat: vehicle.currentLocation.lat,
      lng: vehicle.currentLocation.lng
    });
  });

  broadcastSSE("telemetry_tick", { vehicles: state.vehicles });
}, 2000);

const MIME_TYPES = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".mp3": "audio/mpeg"
};

function serveStatic(req, res, pathname) {
  let safePath = pathname === "/" ? "/index.html" : pathname;
  let filePath = path.join(PUBLIC_DIR, safePath);

  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403, { "Content-Type": "text/plain" });
    return res.end("Forbidden");
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain" });
      return res.end("File Not Found");
    }
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": contentType });
    res.end(data);
  });
}

function parseJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", chunk => { body += chunk; });
    req.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (err) {
        reject(err);
      }
    });
  });
}

const server = http.createServer(async (req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;
  const method = req.method;

  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  if (pathname === "/api/stream" && method === "GET") {
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "Connection": "keep-alive"
    });
    res.write("retry: 1000\n\n");
    sseClients.add(res);

    req.on("close", () => {
      sseClients.delete(res);
    });
    return;
  }

  if (pathname === "/api/vehicles" && method === "GET") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ success: true, count: state.vehicles.length, vehicles: state.vehicles }));
  }

  if (pathname.startsWith("/api/vehicles/") && method === "GET") {
    const id = pathname.replace("/api/vehicles/", "");
    const vehicle = state.vehicles.find(v => v.id === id);
    if (!vehicle) {
      res.writeHead(404, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ success: false, error: "Vehicle not found" }));
    }
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ success: true, vehicle }));
  }

  if (pathname === "/api/geofences" && method === "GET") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ success: true, geofences: state.geofences }));
  }

  if (pathname === "/api/hospitals" && method === "GET") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ success: true, hospitals: state.hospitals }));
  }

  if (pathname === "/api/incidents" && method === "GET") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ success: true, incidents: state.incidents }));
  }

  if (pathname.startsWith("/api/blackbox/") && method === "GET") {
    const id = pathname.replace("/api/blackbox/", "");
    const history = getBlackboxHistory(id);
    const vehicle = state.vehicles.find(v => v.id === id);
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ success: true, vehicleId: id, vehicle, telemetryHistory: history }));
  }

  if (pathname === "/api/telemetry" && method === "POST") {
    try {
      const payload = await parseJsonBody(req);
      const { vehicleId, lat, lng, speed, gx, gy, gz, tiltAngle } = payload;
      const vehicle = state.vehicles.find(v => v.id === (vehicleId || "RS-GOA-101"));

      if (!vehicle) {
        res.writeHead(404, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ success: false, error: "Vehicle not found" }));
      }

      const prevTelemetry = { ...vehicle.telemetry };
      vehicle.currentLocation.lat = lat || vehicle.currentLocation.lat;
      vehicle.currentLocation.lng = lng || vehicle.currentLocation.lng;
      vehicle.telemetry.speed = speed !== undefined ? speed : vehicle.telemetry.speed;
      vehicle.telemetry.gx = gx || 0;
      vehicle.telemetry.gy = gy || 0;
      vehicle.telemetry.gz = gz !== undefined ? gz : 1;
      vehicle.telemetry.gForce = calculateGForceMagnitude(gx, gy, gz);
      vehicle.telemetry.tiltAngle = tiltAngle || 0;
      vehicle.telemetry.lastUpdated = new Date().toISOString();

      const crashCheck = detectCrashImpact(vehicle.telemetry, prevTelemetry, vehicle.type);
      if (crashCheck.isCrash) {
        vehicle.status = "CRASH_SOS";
        const nearestHosp = findNearestHospital(vehicle.currentLocation.lat, vehicle.currentLocation.lng, state.hospitals);
        const newInc = {
          id: `INC-2026-${Math.floor(1000 + Math.random() * 9000)}`,
          vehicleId: vehicle.id,
          plate: vehicle.plate,
          type: "CRASH_SOS",
          severity: crashCheck.severity,
          timestamp: new Date().toISOString(),
          location: { ...vehicle.currentLocation },
          gForce: crashCheck.gForce,
          impactSpeed: crashCheck.speedBeforeImpact,
          renterName: vehicle.renter.name,
          phone: vehicle.renter.phone,
          bloodGroup: vehicle.renter.bloodGroup,
          hospitalAssigned: nearestHosp ? nearestHosp.name : "Goa Medical College (GMC)",
          status: "DISPATCHED_108",
          etaMins: nearestHosp ? nearestHosp.estimatedEtaMins : 6,
          reasons: crashCheck.reasons
        };
        state.incidents.unshift(newInc);
        state.activeSos = {
          vehicleId: vehicle.id,
          incidentId: newInc.id,
          status: "COUNTDOWN",
          countdownSeconds: 10,
          timestamp: new Date().toISOString(),
          hospital: nearestHosp
        };
        broadcastSSE("crash_alert", { incident: newInc, activeSos: state.activeSos });
      }

      recordBlackboxPoint(vehicle.id, {
        speed: vehicle.telemetry.speed,
        gx: vehicle.telemetry.gx,
        gy: vehicle.telemetry.gy,
        gz: vehicle.telemetry.gz,
        gForce: vehicle.telemetry.gForce,
        tiltAngle: vehicle.telemetry.tiltAngle,
        lat: vehicle.currentLocation.lat,
        lng: vehicle.currentLocation.lng
      });

      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ success: true, vehicle, crashDetected: crashCheck.isCrash }));
    } catch (err) {
      res.writeHead(400, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ success: false, error: err.message }));
    }
  }

  if (pathname === "/api/simulation/preset" && method === "POST") {
    try {
      const payload = await parseJsonBody(req);
      const scenario = payload.scenario;

      if (scenario === "CRASH_NH66") {
        const vehicle = state.vehicles.find(v => v.id === "RS-GOA-101");
        vehicle.status = "CRASH_SOS";
        vehicle.currentLocation = { lat: 15.5030, lng: 73.8340, address: "NH66 Mandovi River Bridge Approach" };
        vehicle.telemetry.speed = 0;
        vehicle.telemetry.gForce = 4.85;
        vehicle.telemetry.tiltAngle = 78;
        vehicle.safetyScore = 45;

        const nearestHosp = findNearestHospital(15.5030, 73.8340, state.hospitals);
        const newInc = {
          id: `INC-2026-${Math.floor(1000 + Math.random() * 9000)}`,
          vehicleId: vehicle.id,
          plate: vehicle.plate,
          type: "CRASH_SOS",
          severity: "CRITICAL",
          timestamp: new Date().toISOString(),
          location: { ...vehicle.currentLocation },
          gForce: 4.85,
          impactSpeed: 58,
          renterName: vehicle.renter.name,
          phone: vehicle.renter.phone,
          bloodGroup: vehicle.renter.bloodGroup,
          hospitalAssigned: nearestHosp.name,
          status: "COUNTDOWN_ACTIVE",
          etaMins: nearestHosp.estimatedEtaMins
        };
        state.incidents.unshift(newInc);
        state.activeSos = {
          vehicleId: vehicle.id,
          incidentId: newInc.id,
          status: "COUNTDOWN",
          countdownSeconds: 10,
          timestamp: new Date().toISOString(),
          hospital: nearestHosp
        };
        seedInitialBlackbox(vehicle);
        broadcastSSE("crash_alert", { incident: newInc, activeSos: state.activeSos });
      } else if (scenario === "BEACH_TRESPASS") {
        const vehicle = state.vehicles.find(v => v.id === "RS-GOA-103");
        vehicle.status = "GEOFENCE_BREACH";
        vehicle.currentLocation = { lat: 15.5435, lng: 73.7550, address: "Calangute Beachfront Sand Strip" };
        vehicle.telemetry.speed = 28;
        vehicle.safetyScore = 52;
        const newInc = {
          id: `INC-2026-${Math.floor(1000 + Math.random() * 9000)}`,
          vehicleId: vehicle.id,
          plate: vehicle.plate,
          type: "GEOFENCE_BREACH",
          severity: "HIGH",
          timestamp: new Date().toISOString(),
          location: { ...vehicle.currentLocation },
          zone: "Calangute Beachfront Restricted Sand Zone",
          penaltyFine: 5000,
          renterName: vehicle.renter.name,
          status: "POLICE_ALERTED"
        };
        state.incidents.unshift(newInc);
        broadcastSSE("incident_alert", { incident: newInc });
      } else if (scenario === "FONTAINHAS_SPEED") {
        const vehicle = state.vehicles.find(v => v.id === "RS-GOA-102");
        vehicle.status = "SPEEDING";
        vehicle.currentLocation = { lat: 15.4989, lng: 73.8315, address: "Rua 31 de Janeiro, Fontainhas" };
        vehicle.telemetry.speed = 44;
        vehicle.safetyScore = 68;
        const newInc = {
          id: `INC-2026-${Math.floor(1000 + Math.random() * 9000)}`,
          vehicleId: vehicle.id,
          plate: vehicle.plate,
          type: "HERITAGE_ZONE_OVERSPEED",
          severity: "MODERATE",
          timestamp: new Date().toISOString(),
          location: { ...vehicle.currentLocation },
          zone: "Fontainhas Latin Quarter Heritage Zone (Limit: 20 km/h)",
          penaltyFine: 500,
          renterName: vehicle.renter.name,
          status: "FINED_AUTO"
        };
        state.incidents.unshift(newInc);
        broadcastSSE("incident_alert", { incident: newInc });
      } else if (scenario === "RESET") {
        state.vehicles = JSON.parse(JSON.stringify(VEHICLES));
        state.vehicles.forEach(v => seedInitialBlackbox(v));
        state.activeSos = null;
        broadcastSSE("state_reset", { vehicles: state.vehicles });
      }

      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ success: true, scenario, state }));
    } catch (err) {
      res.writeHead(400, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ success: false, error: err.message }));
    }
  }

  if (pathname === "/api/sos/cancel" && method === "POST") {
    if (state.activeSos) {
      state.activeSos.status = "CANCELLED";
      const vehicle = state.vehicles.find(v => v.id === state.activeSos.vehicleId);
      if (vehicle) {
        vehicle.status = "ACTIVE";
      }
      broadcastSSE("sos_cancelled", { message: "SOS Cancelled by Renter (False Alarm)" });
    }
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ success: true, message: "SOS Cancelled" }));
  }

  return serveStatic(req, res, pathname);
});

server.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`  RENT SAFE GOA - SMART RENTAL VEHICLE SENTINEL `);
  console.log(`  Live Server running at: http://localhost:${PORT}`);
  console.log(`  Open Dashboard:     http://localhost:${PORT}/`);
  console.log(`  Open Driver HUD:    http://localhost:${PORT}/driver.html`);
  console.log(`  Open 108 Dispatch:  http://localhost:${PORT}/emergency.html`);
  console.log(`=======================================================`);
});
