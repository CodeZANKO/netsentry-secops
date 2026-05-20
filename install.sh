#!/usr/bin/env bash

echo "============================================"
echo "  NETSENTRY - Installing Dependencies"
echo "============================================"

# ---- Node dependencies ----
echo "Deleting old node_modules and lock file..."
rm -rf node_modules
rm -f package-lock.json

echo "Installing core npm packages..."
npm install

echo "Installing required dependencies..."
npm install express cors body-parser express-session bcryptjs better-sqlite3

echo
echo "============================================"
echo "  Checking / Installing Nmap (Linux/macOS)"
echo "============================================"

if command -v nmap >/dev/null 2>&1; then
    echo "Nmap is already installed on this system."
else
    echo "Nmap not found. Attempting to install..."

    if command -v apt >/dev/null 2>&1; then
        echo "Detected apt (Debian/Ubuntu/Kali)."
        sudo apt update && sudo apt install -y nmap
    elif command -v dnf >/dev/null 2>&1; then
        echo "Detected dnf (Fedora)."
        sudo dnf install -y nmap
    elif command -v yum >/dev/null 2>&1; then
        echo "Detected yum (RHEL/CentOS)."
        sudo yum install -y nmap
    elif command -v zypper >/dev/null 2>&1; then
        echo "Detected zypper (openSUSE)."
        sudo zypper install -y nmap
    elif command -v brew >/dev/null 2>&1; then
        echo "Detected Homebrew (macOS/Linuxbrew)."
        brew install nmap
    else
        echo "[!] Could not detect a supported package manager."
        echo "    Please install Nmap manually from https://nmap.org/download.html"
    fi
fi

echo
echo "Installation complete!"
