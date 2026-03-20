# SNOCKS Ops Hub — Deploy Guide

## Opción A: Vercel (Recomendado — 10 minutos, gratis)

### Paso 1: Sube el proyecto a GitHub
```bash
# En tu terminal:
git init
git add .
git commit -m "SNOCKS Ops Hub v1"
git remote add origin https://github.com/TU_USUARIO/snocks-ops-hub.git
git push -u origin main
```

### Paso 2: Conecta con Vercel
1. Ve a **https://vercel.com** → Login con GitHub
2. "Add New Project" → Importa `snocks-ops-hub`
3. Framework: **Vite** (se detecta automáticamente)
4. Build Command: `npm run build` | Output: `dist`
5. Clic en **Deploy** → en ~2 minutos tienes:

```
https://snocks-ops-hub.vercel.app
```

### Paso 3 (Opcional): Dominio privado
- En Vercel → Settings → Domains → añade un dominio propio
- O usa el subdominio `.vercel.app` que nadie puede buscar si no tiene la URL

> 🔒 La app no tiene Google indexing (`noindex`). Solo quien tenga el link puede acceder.

---

## Opción B: Con datos reales (siguiente fase)

### Arquitectura completa:

```
Sellerboard CSV export (diario)
         ↓
   Python Backend (FastAPI)
   ├── sellerboard_parser.py
   ├── anomaly_detection.py
   └── events/planner.py
         ↓
      REST API
   /api/kpis
   /api/alerts
   /api/events
         ↓
   React Frontend (Ops Hub)
   fetch('/api/kpis') cada hora
```

### Deploy backend en Railway (gratis hasta $5/mes):
```bash
pip freeze > requirements.txt
# Crea main.py con FastAPI
railway login
railway up
```

### Variables de entorno necesarias:
```
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/...
SP_API_CLIENT_ID=...
SP_API_CLIENT_SECRET=...
SP_API_REFRESH_TOKEN=...
```

---

## Slack Privado — Setup (5 minutos)

### 1. Crea el canal privado
- En Slack: `+` → "Create a channel"
- Nombre: `nerve-center-privado` (o como quieras)
- Tipo: **Private** ← importante
- Solo añádete a ti mismo

### 2. Crea el Webhook
1. Ve a https://api.slack.com/apps
2. "Create New App" → "From Scratch"
3. Nombre: `Brand Nerve Center` · Workspace: SNOCKS Group
4. Sidebar: "Incoming Webhooks" → Toggle ON
5. "Add New Webhook to Workspace" → Selecciona tu canal privado
6. Copia el URL: `https://hooks.slack.com/services/T.../B.../...`

### 3. Añade el URL al script
```bash
# En .env (nunca subas esto a GitHub):
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/TU_URL_AQUI
```

### 4. Test:
```bash
python slack_private_notifier.py --test    # Solo imprime, no envía
python slack_private_notifier.py           # Envía de verdad
```

### 5. Automatización diaria (Mac/Linux):
```bash
crontab -e
# Añade esta línea (ejecuta cada día a las 06:30):
30 6 * * * cd /ruta/al/proyecto && python slack_private_notifier.py >> /tmp/nerve-center.log 2>&1
```

---

## Estructura del proyecto

```
snocks-ops-hub-deploy/
├── index.html                    # Punto de entrada
├── package.json                  # Dependencias
├── vite.config.js                # Config de build
├── src/
│   ├── main.jsx                  # React entry
│   └── App.jsx                   # Ops Hub completo
├── slack_private_notifier.py     # Notificador Slack privado
└── DEPLOY_GUIDE.md               # Este archivo

# Módulos del sistema de análisis (carpeta separada):
snocks_nerve_center/
├── ingestion/sellerboard_parser.py
├── analysis/anomaly_detection.py
├── events/planner.py
└── config/settings.py
```

---

## URLs de referencia
- Vercel: https://vercel.com
- Slack API: https://api.slack.com/apps
- Railway: https://railway.app
- Vite docs: https://vitejs.dev
```
