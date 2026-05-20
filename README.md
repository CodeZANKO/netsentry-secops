# 🛡️ NetSentry SecOps

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/Language-TypeScript-blue.svg)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Backend-Node.js-green.svg)](https://nodejs.org/)

**NetSentry SecOps** is a professional, full-featured Security Operations and Vulnerability Auditing Dashboard specifically designed for network security practitioners, sysadmins, and penetration testers to audit, monitor, and harden FTP and SFTP infrastructure.

![NetSentry Dashboard Screenshot](screenshot.png)

---

## 🚀 Features

- **📊 Comprehensive SecOps Dashboard:** Get high-level analytics, real-time activity charts, audit success/failure ratios, and system health status.
- **🎯 Target Management Library:** Build and categorize a database of targets with custom tags and protocols.
- **🔍 Active Scanning & Fingerprinting:** Analyze server banners, detect versions, identify protocols, and map active features.
- **⚔️ Dictionary Auditing (Brute-Force Auditing):** Simulate dictionary attacks on target hosts to verify credential strength. Includes default dictionaries and preset groups (e.g., IoT credentials).
- **📂 Secure Remote File Manager:** Audit remote directories directly through the secure file browsing interface.
- **💣 CVE & Exploit Database Integration:** Query real-time CVEs/vulnerabilities directly from public databases based on the detected server banner.
- **📡 Port Discovery (Nmap Integration):** Run regular, quick, or full port scans using your local Nmap engine directly from the UI.
- **✉️ Automated Alerts (SMTP):** Set up secure email alerts to automatically notify security teams when verified access is successfully confirmed.
- **🔒 Encrypted Session Control:** Secure admin portal with SQLite-backed session persistence.

---

## 🛠️ Tech Stack

- **Frontend:** React, TypeScript, Vite, TailwindCSS, Lucide Icons, Recharts.
- **Backend:** Express.js, SQLite3 (persistent storage), Nodemailer (email alerts), basic-ftp, ssh2.
- **Auditing Engine:** Nmap binary command interface, CVE search API integration.

---

## 🏁 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v16+ recommended)
- Optional: [Nmap](https://nmap.org/) (installed and added to system PATH for network discovery scans)

### Installation
1. Clone this repository to your local machine.
2. Install dependencies:
   ```bash
   npm install
   ```

### Running the Application

To run the application, you need to start both the **Backend API Server** and the **Vite Dev Server**. You can use the provided run scripts:

#### Windows
Double-click `run.bat` (to start the Vite dev server) and `run2.bat` (to start the Backend server) or execute:
```cmd
# Terminal 1: Run Frontend
npm run dev

# Terminal 2: Run Backend
npm run server
```

#### macOS / Linux
Run the shell scripts:
```bash
chmod +x run.sh run2.sh
./run.sh    # Starts Frontend
./run2.sh   # Starts Backend
```

---

## 🔑 Default Credentials

Upon first launch, the local SQLite database will initialize with the following default security operator credentials:
- **Username:** `ftpzan`
- **Password:** `ftpzan`

> [!WARNING]
> Please change the default admin credentials inside the **Settings** tab immediately after your first successful login.

---

## 📜 License

Distributed under the MIT License. See `LICENSE` for details.
