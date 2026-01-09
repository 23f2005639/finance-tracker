# Finance Tracker

A personal expense tracker that lets you log expenses in plain English. Just type something like "spent 500 on groceries and 200 on coffee" and the AI figures out the rest.

Everything runs locally on your machine - no cloud, no subscriptions, your data stays with you.

## Quick Start

You'll need:
- Python 3.11+
- Node.js 18+
- Ollama (for the AI bit)

### 1. Get the AI model running

```bash
# Install Ollama from https://ollama.com, then:
ollama pull qwen2.5-coder:7b
ollama serve
```

### 2. Start the backend

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### 3. Start the frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 and you're good to go.

## How it works

- Type your expenses naturally in the input box
- Hit "Analyze" and the AI extracts items, amounts, and categories
- Confirm and save - data gets stored in an Excel file locally
- Check the stats tab to see where your money's going

## Project Structure

```
backend/   - FastAPI server + AI integration
frontend/  - React app with Tailwind CSS
```

## Access from your phone (or anywhere)

If you want to use this from your phone while out, Tailscale makes it dead simple.

### Setup (one-time)

1. Install Tailscale on your computer and phone - grab it from https://tailscale.com
2. Sign in with the same account on both devices
3. On Linux, run:
   ```bash
   sudo systemctl enable --now tailscaled
   sudo tailscale up
   ```
4. Note your Tailscale IP: `tailscale ip -4` (looks like 100.x.x.x)

### Running for remote access

Start the backend and frontend to listen on all interfaces:

```bash
# Backend
cd backend
uvicorn main:app --host 0.0.0.0 --port 8000

# Frontend (in another terminal)
cd frontend
npm run dev -- --host
```

Now on your phone, make sure Tailscale is connected, then open `http://YOUR_TAILSCALE_IP:5173` in your browser.

That's it - works from anywhere as long as both devices are on Tailscale.
