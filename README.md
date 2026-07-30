# 💰 FinTech Ledger

A full-stack web application for managing financial transactions with built-in **idempotency** to prevent duplicate payments — critical for real-world payment systems.

## 🚀 Features
- **Deposit & Withdraw** funds
- **Real-time balance** updates
- **Idempotency keys** prevent double charging (bank-grade safety)
- **Transaction history** with timestamps
- **Prevents overdrafts** (insufficient funds blocking)

## 🛠️ Tech Stack
- **Frontend:** React, Vite, Axios, UUID
- **Backend:** Python, Flask, SQLite
- **Database:** SQLite

## ▶️ How to Run Locally
1. **Start Backend:** `cd backend && venv\Scripts\python.exe server.py`
2. **Start Frontend:** `cd frontend && npm run dev`
3. Open `http://localhost:5173`
