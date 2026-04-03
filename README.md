# VulnWatch — CSIRT Vulnerability Intelligence Dashboard

Dashboard professionnel de surveillance des vulnérabilités en temps réel.  
Sources : **NIST NVD** · **ANSSI/CERT-FR** · **NCSC-NL** · **ENISA** · **CISA** · **CIRCL**

---

## Stack

- **Backend** : Node.js + Express — NVD API v2 + flux RSS/Atom multi-CERT + CIRCL CVE API
- **Scheduler** : `node-cron` — refresh automatique journalier (minuit par défaut)
- **Cache** : SQLite via `better-sqlite3` — `data/vulns.db`, WAL mode, persistance crash-safe
- **Frontend** : React + Vite + Recharts — thème clair/sombre (persisté en localStorage)

---

## Installation

```bash
# 1. Cloner / extraire le projet
cd vuln-dashboard

# 2. Installer toutes les dépendances (backend + frontend)
npm run install:all

# 3. Configurer l'environnement (optionnel mais recommandé)
cp .env.example .env
# Éditer .env : ajouter NVD_API_KEY pour augmenter les rate limits
```

### Clé API NIST NVD (optionnelle)

Sans clé : 5 req/30s — suffisant pour usage normal.  
Avec clé : 50 req/30s — recommandé pour rafraîchissements fréquents.  
Demande gratuite sur : https://nvd.nist.gov/developers/request-an-api-key

---

## Lancement

### Mode développement (hot-reload)

```bash
npm run dev
```

- Backend : http://localhost:3001
- Frontend : http://localhost:5173 (avec proxy API)

### Mode production

```bash
npm run build
npm start
```

- Application complète sur : http://localhost:3001

---

## Configuration `.env`

| Variable | Défaut | Description |
|---|---|---|
| `NVD_API_KEY` | _(vide)_ | Clé API NIST NVD |
| `PORT` | `3001` | Port du serveur |
| `CRON_SCHEDULE` | `0 0 * * *` | Schedule cron (tous les jours à minuit) |
| `NVD_RESULTS_PER_PAGE` | `50` | Nombre de CVEs NVD par fetch |

---

## API Endpoints

| Route | Description |
|---|---|
| `GET /api/vulnerabilities` | Liste paginée avec filtres |
| `GET /api/stats` | Statistiques globales |
| `GET /api/lastupdate` | Timestamp du dernier refresh |
| `POST /api/refresh` | Déclencher un refresh manuel |
| `GET /api/status` | Health check (counts par source) |

### Paramètres `/api/vulnerabilities`

- `source` : `all` / `nvd` / `ccb` (EU CERTs) / `circl`
- `severity` : `all` / `CRITICAL` / `HIGH` / `MEDIUM` / `LOW` / `INFO`
- `search` : texte libre (CVE-ID, vendor, keyword)
- `sort` : `published` / `score` / `severity`
- `page` : numéro de page (défaut: 1)
- `limit` : entrées par page (défaut: 25)

---

## Sources de données

### NIST NVD
- API v2 : `https://services.nvd.nist.gov/rest/json/cves/2.0`
- Fenêtre : 7 derniers jours
- Données : CVE-ID, CVSS score, description, CWE, références, CPE (produits affectés)

### Flux RSS/Atom (EU CERTs + CISA)
Parseur regex robuste — fonctionne même si le flux contient du HTML invalide.

| Source | URL |
|---|---|
| ANSSI / CERT-FR | `https://www.cert.ssi.gouv.fr/feed/` |
| NCSC-NL | `https://advisories.ncsc.nl/rss/advisories` |
| ENISA | `https://www.enisa.europa.eu/rss.xml` |
| CISA | `https://www.cisa.gov/uscert/ncas/alerts.xml` |

### CIRCL CVE API
- Endpoint : `https://cve.circl.lu/api/last/50`
- Format : CVE 5.0 JSON
- Données : CVE-ID, CVSS v3, description, CWE, références, vendors affectés

---

## Structure

```
vuln-dashboard/
├── server/
│   └── index.js          # Backend Express + fetchers + cron
├── client/
│   └── src/
│       ├── App.jsx        # Layout principal + toggle thème clair/sombre
│       ├── index.css      # Variables CSS (thème clair + dark via [data-theme="dark"])
│       └── components/
│           ├── Header.jsx
│           ├── Sidebar.jsx
│           ├── StatsBar.jsx
│           ├── SeverityChart.jsx
│           ├── VendorChart.jsx
│           ├── VulnTable.jsx
│           ├── VulnDetail.jsx
│           └── SourcePanel.jsx
├── data/
│   └── vulns.db          # Base SQLite (auto-créée au démarrage)
├── .env.example
└── package.json
```
