# 🛵 RentSafe Goa — Smart Rental Vehicle Sentinel & Accident Telematics
> **Theme:** Smart Tourism, Road Safety, IoT & Emergency Response  
> **Target Region:** Goa, India (Goa Traffic Police, Directorate of Health Services 108, Goa Tourism Dept, Rental Operators)

[![Goa Hackathon Project](https://img.shields.io/badge/Goa%20Hackathon-Submission%20Ready-06b6d4.svg)](#)
[![Zero Dependency](https://img.shields.io/badge/Architecture-Zero--Dependency%20Node.js-10b981.svg)](#)
[![Emergency Dispatch](https://img.shields.io/badge/Emergency%20Response-108%20%2F%20112%20Integrated-ef4444.svg)](#)

---

## 🌊 1. The Problem in Goa
Over 8 million tourists visit Goa every year, and the majority rent **scooters (Activas), cruisers (Royal Enfields), and 4x4 SUVs (Thars)** to explore the state. However, this creates severe safety and civic challenges:
1. **High Two-Wheeler Fatalities:** Unfamiliarity with narrow coastal roads, monsoon potholes, and NH66 traffic leads to frequent severe accidents.
2. **Delayed Emergency Response (Loss of Golden Hour):** Crashes in remote areas or late at night often go unnoticed for critical minutes, causing preventable loss of life.
3. **Heritage & Environmental Violations:**
   - Tourists driving 4x4 vehicles directly onto protected beach sands (e.g., Calangute, Baga, Morjim Turtle Nesting zones).
   - Speeding and loud engine revving through delicate heritage quarters like **Fontainhas Latin Quarter** in Panaji.
4. **Rental Operator Security Deposit Disputes:** High vehicle damage rates and unfair deposit forfeiture create friction between local Goan rental businesses and tourists.

---

## ⚡ 2. The Solution: RentSafe Goa
**RentSafe Goa** is a smartphone-as-a-sensor telematics, geofencing, and automated accident emergency dispatch platform built specifically for Goa's rental ecosystem.

```
       📱 Renter Smartphone (Handlebar Mount)
                         │
        [GPS + 3-Axis Accelerometer + Tilt Angle]
                         │ (Real-time Stream)
                         ▼
        ⚙️ RentSafe Telematics & Geofencing Engine
       ┌─────────────────┴──────────────────┐
       │                                    │
       ▼                                    ▼
💥 AI Crash Physics Detector      🛑 Goa Geofence Sentinel
 • Impact Spikes (>3.5G)           • Fontainhas (Max 20 km/h)
 • Rapid Velocity Collapse         • Beach Sands (Zero Motor)
 • 2-Wheeler Rollover (>65°)       • Chorla Ghat Mountain Pass
       │                                    │
       ▼                                    ▼
🚨 Goa 108 Emergency Dispatch      ⚠️ Automated Penalty / Fine
 • 10s False-Alarm Buffer          • Security Deposit Deduction
 • Victim Blood Group & Contacts   • Tourism Police Alert
 • Nearest Trauma Unit (GMC)
```

---

## 🏆 3. Core Innovations & Features

### 📡 A. Zero-Hardware Smartphone-as-a-Sensor Model
- No expensive OBD-II dongles or GPS tracker installations needed.
- Leverages the tourist’s smartphone sensors (HTML5 `DeviceMotion` & `DeviceOrientation` APIs) when mounted on the handlebar.

### 💥 B. AI Multi-Factor Crash Physics Classifier
- Evaluates 3-axis accelerometer vector magnitude:  
  $$G_{\text{total}} = \sqrt{G_x^2 + G_y^2 + G_z^2}$$
- Detects violent impact spikes ($> 3.5\text{G}$) correlated with sudden deceleration and bike rollover angles ($> 65^\circ$).

### 🚑 C. Automated Goa 108 Emergency Dispatch Center
- **10-Second Pre-Dispatch Countdown:** Gives conscious riders a grace window to cancel false alarms (e.g., dropped phone).
- **Emergency Victim Dossier:** Immediately dispatches rider identity, blood group, emergency contact, vehicle registration, exact GPS coordinates, and nearest hospital routing (Goa Medical College Bambolim, North Goa District Hospital Mapusa, Victor Hospital Margao).
- **Forensic Blackbox Replay:** Plots 30-second pre-crash velocity deceleration curves and 3-axis impact waveforms for insurance and police investigation.

### 🗺️ D. Goa Intelligent Geofence Sentinel
- 🛑 **Fontainhas Heritage Quarter:** Strictly enforces 20 km/h speed limit and quiet riding.
- 🏖️ **Calangute & Baga Sands:** Prohibits motor vehicles on sand; triggers immediate fine and police notification.
- 🐢 **Morjim Olive Ridley Turtle Sanctuary:** Strict zero-motor boundary protection.
- ⚡ **Chorla Ghat Mountain Pass:** Warns on extreme lean angles and sharp hairpin curves.

### 💰 E. Smart Renter Safety Score & Deposit Cashback
- Dynamic **0–100 Safety Score** rewards cautious riding with instant **₹500 deposit cashbacks**, gamifying safe tourism in Goa.

---

## 🛠️ 4. Tech Stack & Architecture

| Layer | Technologies |
| :--- | :--- |
| **Backend & Telematics Engine** | Node.js (Native HTTP, Server-Sent Events SSE, Ray-Casting Geofence Math) |
| **Frontend & Live Map** | HTML5, CSS3 Glassmorphism, Leaflet.js, OpenStreetMap, CartoDB Tiles |
| **Forensic Charts** | HTML5 High-Performance Canvas API (Zero external charting bloat) |
| **Sensor Ingress** | HTML5 DeviceMotion & DeviceOrientation APIs |
| **Emergency Audio** | Web Audio API Synthetic Chime (Zero MP3 file dependency) |

---

## 🚀 5. Quick Start & Running the Project

### Step 1: Start the Server
Run the application using Node.js:
```bash
node server.js
```

### Step 2: Open in Your Browser
- **Live Fleet & Telematics Dashboard:** [http://localhost:3000/](http://localhost:3000/)
- **Renter Mobile Driver HUD:** [http://localhost:3000/driver.html](http://localhost:3000/driver.html)
- **108 Emergency Dispatch & Blackbox Portal:** [http://localhost:3000/emergency.html](http://localhost:3000/emergency.html)

---

## 🎬 6. Step-by-Step Live Demo Script for Judges

| Step | Action | What to Explain to Judges |
| :--- | :--- | :--- |
| **1. Overview** | Open [http://localhost:3000/](http://localhost:3000/) | Show the live Goa map tracking rental scooters, Royal Enfields, and Thars in Panaji, Calangute, and Anjuna. Point out the color-coded Goa geofences (Fontainhas, Beach Sands, Ghats). |
| **2. Simulate Crash** | Click **"💥 1. Simulate High-Impact Crash"** | Watch the live alert trigger: A **4.85G collision** on Mandovi Bridge triggers an emergency modal with a 10s countdown, victim blood group (AB+), and auto-routes to Goa Medical College (GMC). |
| **3. Blackbox Forensics** | Open **"🚨 108 Dispatch & Blackbox"** | Show the interactive canvas charts displaying the 30-second pre-crash speed drop ($54 \rightarrow 0\text{ km/h}$) and the accelerometer shockwave spike for police forensics. |
| **4. Beach Violation** | Click **"🏖️ 2. Simulate Beach Sand Trespass"** | Show the Mahindra Thar entering Calangute Beach sands, triggering an automatic ₹5,000 fine and deposit freeze. |
| **5. Heritage Zone** | Click **"🛑 3. Simulate Heritage Zone Speeding"** | Show the bike exceeding 20 km/h in Fontainhas Latin Quarter, triggering a speed advisory and safety score reduction. |
| **6. Driver Phone HUD** | Open [http://localhost:3000/driver.html](http://localhost:3000/driver.html) | Demonstrate the handlebar-mounted mobile view with live speedometer, zone alerts, safety score cashback tracker, and SOS button. |

---

## 📦 7. How to Download the Project Archive
A pre-packaged ZIP archive `RentSafe-Goa-Hackathon.zip` is included in this repository.  
To re-generate the package anytime, run:
```bash
node create-zip.js
```

---

## 👥 8. Team & Hackathon Submission Details
- **Project Name:** RentSafe Goa
- **Hackathon:** Goa Hackathon
- **Vision:** Zero road fatalities and sustainable heritage mobility for Goa.
