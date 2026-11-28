<div align="center">

<img src="https://raw.githubusercontent.com/tandpfun/skill-icons/main/icons/React-Dark.svg" width="60" />
<img src="https://raw.githubusercontent.com/tandpfun/skill-icons/main/icons/NodeJS-Dark.svg" width="60" />
<img src="https://raw.githubusercontent.com/tandpfun/skill-icons/main/icons/MongoDB.svg" width="60" />
<img src="https://raw.githubusercontent.com/tandpfun/skill-icons/main/icons/TailwindCSS-Dark.svg" width="60" />

# ⚡ Velora

### AI-Powered Collaborative Development Platform

*Build faster. Code smarter. Deploy instantly.*

**[🌐 View Live Demo on Render](https://velora-jgrm.onrender.com/) (Update URL with your exact Render link)**

[![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white&style=for-the-badge)](https://react.dev)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=node.js&logoColor=white&style=for-the-badge)](https://nodejs.org)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white&style=for-the-badge)](https://mongodb.com)
[![Gemini AI](https://img.shields.io/badge/Gemini-AI-4285F4?logo=google&logoColor=white&style=for-the-badge)](https://deepmind.google/technologies/gemini)
[![Web3](https://img.shields.io/badge/Web3-MetaMask-F6851B?logo=metamask&logoColor=white&style=for-the-badge)](https://metamask.io)

</div>

---

<div align="center">
  <img src="./public/media__1777395313974.png" alt="Velora Workspace Screenshot" width="850" style="border-radius: 12px; box-shadow: 0px 4px 15px rgba(163, 230, 53, 0.4);" />
</div>

## 🧩 The Problem

Modern software development is heavily fragmented. Developers lose countless hours to:
- **Environment Setup Hell** — Configuring runtimes, dependencies, and toolchains before writing a single line of code.
- **Lack of Collaboration** — Traditional IDEs don't natively support real-time team coding.
- **Disconnected AI** — Switching context between chat windows (like ChatGPT) and your editor breaks flow.
- **Zero Gamification** — Beginners lack motivation when learning difficult data structures and algorithms.

**Velora** is the unified solution: an AI-first, multi-player, in-browser IDE that lets teams build, audit, run, and deploy entire full-stack projects seamlessly.

---

## ✨ Jaw-Dropping Features

### 🤝 Real-Time Multi-Player Coding
- Multiple developers can jump into the same workspace and type code simultaneously with zero latency via WebSockets.
- Presence indicators show exactly who is online.

### 🤖 Generative AI Pair Programmer (`@ai`)
- Type `@ai generate a react login component` in the workspace chat.
- The AI responds with a complete, structured file tree JSON and auto-injects the code directly into your project files. No copy-pasting needed.
- Uses the cutting-edge **Google Gemini 2.5 Flash** model with a robust self-healing API key rotation system to handle rate limits.

### 🛡️ One-Click Security & Complexity Scanner
- Highlight any file and run an **AI Code Audit**.
- Detects security vulnerabilities (XSS, Injection), identifies the Big-O Time & Space complexity, and recommends optimizations. 
- Results are beautifully rendered in a glowing UI overlay.

### 🚀 Instant WebContainers & IPFS Deployment
- Run full Node.js backends and React frontends directly in your browser using **StackBlitz WebContainers**.
- **Deploy to Web3:** Click one button to push your entire project bundle to IPFS via Pinata for decentralized hosting.

### 🏆 Web3 Gated C++ Practice Arena
- **MetaMask Authentication:** Connect your crypto wallet (nonce-verified signature flow) to get a `@velora.web3` decentralized identity.
- Exclusive access to a curated LeetCode-style C++ Practice Arena (`class Solution` snippets evaluated via **Gemini AI-assisted simulation**, rather than a local C++ driver harness).
- **AI Bug Fixer:** If your solution fails the test cases, one click lets the AI diagnose the bug and patch your code automatically.
- **Gamified Leaderboard:** Earn server-verified XP based on problem difficulty (Easy, Medium, Hard) and climb the real-time global Web3 leaderboard.

### 🔒 Sandboxed File Execution
- Single-file `.js` and `.cpp` runs from the IDE use an isolated **Piston sandbox API** (`PISTON_API_URL`) instead of executing untrusted code on the host server, alongside browser-side **WebContainers** for full Node.js apps.

<div align="center">
  <img src="./public/media__1777397574039.png" alt="Velora Practice Arena" width="850" style="border-radius: 12px; margin-top: 10px;" />
</div>



---

## 🏗️ Architecture Flow

```mermaid
graph TD
    A[Frontend: React 19 + Vite] -->|WebSocket| B(Backend: Node.js + Express)
    A -->|MetaMask Auth| C{Web3 Identity}
    C -->|XP / Problems| D[C++ Practice Arena]
    B <-->|Live Sync| E[(MongoDB: Projects, Users)]
    B <-->|Session Cache| F[(Redis)]
    B <-->|Generative AI| G[Google Gemini API]
    G -->|Code Gen / Audit| A
```

---

## 🛠️ Tech Stack

| Domain | Technology Used |
|---|---|
| **Frontend Framework** | React 19, Vite, Tailwind CSS v4 |
| **Code Editor** | Monaco Editor (`@monaco-editor/react`) |
| **Browser Runtime** | StackBlitz WebContainers API |
| **Backend** | Node.js, Express 5 |
| **Database & Cache** | MongoDB (Mongoose), Redis (ioredis) |
| **Real-Time Engine** | Socket.IO v4 |
| **AI Intelligence** | Google Gemini SDK |
| **Auth / Web3** | JWT, bcrypt, Ethers.js, MetaMask |
| **Decentralized Hosting** | IPFS (Pinata Cloud) |

---

## 🚀 Run It Locally

**Prerequisites:** Node.js v18+, MongoDB, Redis, Gemini API Key, Pinata JWT.

### 1. Clone & Install
```bash
git clone https://github.com/your-username/velora.git
cd velora
```

### 2. Backend Setup
```bash
cd backend
npm install
```
Create `backend/.env`:
```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/velora
JWT_SECRET=your_jwt_secret
GOOGLE_AI_KEY=key_1,key_2  # Comma-separated for auto-rotation
PINATA_JWT=your_pinata_jwt_token
REDIS_HOST=localhost
REDIS_PORT=6379
```
Start Backend:
```bash
npm run dev
```

### 3. Frontend Setup
```bash
cd ../frontend
npm install
```
Create `frontend/.env`:
```env
VITE_API_URL=http://localhost:3000
```
Start Frontend:
```bash
npm run dev
```
👉 Open `http://localhost:5173` and start building!

---

## 💡 Built For Hackathons

Velora was meticulously engineered for hackathon environments to eliminate boilerplate anxiety. By blending **Generative AI, Web3 access, and Real-Time collaboration**, it empowers teams to go from idea to decentralized deployment in record time.

<div align="center">
  <h3>Made with ❤️ by Team Velora</h3>
</div>
