#!/bin/bash

echo "============================================"
echo "   NETSENTRY - Starting Server"
echo "============================================"

# node server.js
npm run dev

ctrl+c to stop
echo "============================================"
echo "   NETSENTRY - Stopping Server"
echo "============================================" 
pkill -f "node server.js"
echo "Server stopped."
