#!/bin/bash
# Kill process on port 5173 if it exists
if lsof -ti:5173 > /dev/null 2>&1; then
  echo "Killing process on port 5173..."
  lsof -ti:5173 | xargs kill -9 2>/dev/null
  sleep 1
  echo "✅ Port 5173 cleared"
else
  echo "✅ Port 5173 is already free"
fi

