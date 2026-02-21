# 🧠 Digital Identity Analyzer — Neon Trace  
A premium browser-based intelligence dashboard that reveals what websites can detect about your digital identity — including fingerprint entropy, tracking persistence, infrastructure signals, behavioral telemetry, and privacy exposure.

---

## 🌐 What This Project Does  
Digital Identity Analyzer is an educational, full-stack web application that demonstrates how modern websites analyze and infer information from browser, device, and network signals.

It transforms complex fingerprinting and telemetry data into clear visual insights designed for learning, privacy awareness, and understanding digital exposure.

> ⚠️ No data is stored server-side. All detection happens in your active browser session.

---

## 🔍 Core Features  

- **🧬 Browser Fingerprinting** – Canvas, WebGL, Audio, Fonts, Hardware, and composite identity hashing.  
- **📊 Radar Exposure Visualization** – 6-axis chart showing fingerprint uniqueness, API surface, persistence, privacy posture, behavior entropy, and infrastructure transparency.  
- **🕰 Tracking Persistence Simulation** – Estimates cross-session survival probability using cookies, storage, IP volatility, and fingerprint stability.  
- **🌐 Infrastructure & Header Intelligence** – Detects CDN usage, security headers (CSP, HSTS), cache policy, and referrer strength.  
- **🧠 AI Narrative Summary** – Gemini-powered digital identity assessment with confidence scoring.  
- **🎭 Persona Engine** – Technical familiarity and behavior classification from device and signal metrics.  
- **📍 Interactive Geolocation Map** – IP-based location visualization with accuracy radius and VPN mismatch detection.  
- **📈 Behavioral Signal Tracking** – Mouse movement entropy, scroll depth, typing cadence, focus tracking, engagement scoring.  
- **🛡 Privacy Recommendations** – Personalized suggestions based on your exposure surface.  
- **📸 Presentation Mode & Snapshot Export** – Hide sensitive data and generate shareable summary images.

---

## 🛠️ Technologies Used  

- **Python**  
- **Flask**  
- **JavaScript**  
- **Google Gemini 2.5 Flash (Optional AI Analysis)**  
- **Leaflet.js**  

---

## 🏗️ Architecture Overview  

```
Browser APIs → JS Signal Modules → Flask API → Dashboard Renderer
```

1. Browser-side modules collect hardware, fingerprint, behavioral, and API surface signals.  
2. Server-side endpoints fetch IP intelligence and optional AI narrative analysis.  
3. Results are structured into visual summaries, radar charts, and modular breakdown sections.  
4. Real-time behavioral signals update dynamically during session.

---

## 🚀 Local Development  

### 1️⃣ Clone the repository  
```sh
git clone https://github.com/Danindu05/digital-identity-analyzer.git
cd digital-identity-analyzer
```

### 2️⃣ Install dependencies  
```sh
pip install -r requirements.txt
```

### 3️⃣ Run the server  
```sh
python server.py
```

### 4️⃣ Open in browser  
Visit:
```
http://localhost:5000
```

---

## 🔐 Optional: Enable AI Analysis  

Set your Gemini API key:

**Linux/macOS**
```sh
export GEMINI_API_KEY="your-api-key"
```

**Windows**
```sh
set GEMINI_API_KEY=your-api-key
```

If no key is provided, AI narrative analysis will be skipped.

---

## 🎯 Purpose & Philosophy  

Digital Identity Analyzer is built to:

- Educate users about browser fingerprinting  
- Demonstrate how tracking persistence works  
- Visualize client-side telemetry signals  
- Provide a portfolio-grade technical project  
- Encourage privacy awareness  

This is not a tracking system — it is a transparent demonstration of how tracking systems operate.


---

<p align="center">
  <strong>Digital Identity Analyzer — Because awareness is the first layer of security.</strong>
</p>
