# SCRAPE: High-Stealth Web Extraction Platform

An advanced, full-stack scraping solution designed to bypass modern anti-bot systems (Cloudflare, etc.) using high-stealth browser automation and TLS fingerprinting.

## 📁 Project Structure
- **/backend**: FastAPI service powered by `scrapling` and `camoufox`.
- **/frontend**: Next.js 14 dashboard for data visualization.

## 🔑 Demo Credentials
- **Account**: `calvinandrean456@gmail.com`
- **Password**: `[Your Account Password]`

## 🛠️ Tech Stack
- **Backend**: Python 3.10+, FastAPI, Scrapling, Patchright, Camoufox, Curl-cffi.
- **Frontend**: Next.js 14 (App Router), Tailwind CSS, Shadcn/UI.

## 🚀 Getting Started

### Backend Setup
```bash
cd backend
pip install -r requirements.txt
playwright install
uvicorn main:app --reload
```

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
