# AgriTrust — Digital Farmer Identity Platform

<div align="center">
  <img src="agritrust-admin/public/logo.png" alt="AgriTrust Logo" width="100"/>

  **Bringing transparency and trust to Zimbabwe's tobacco farming ecosystem**

  ![React](https://img.shields.io/badge/React-18-blue)
  ![Node.js](https://img.shields.io/badge/Node.js-18-green)
  ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-blue)
  ![MOSIP](https://img.shields.io/badge/MOSIP-eSignet-orange)
  ![Docker](https://img.shields.io/badge/Docker-Compose-blue)
  ![Africa's Talking](https://img.shields.io/badge/Africa's%20Talking-SMS%20%26%20USSD-red)
</div>

---
## Submission Materials

| File |
|------|
| [Agri-Trust - Africa Digital ID Hackathon  2026.pptx](https://github.com/user-attachments/files/26490681/Agri-Trust.-.Africa.Digital.ID.Hackathon.2026.pptx)
| [Agri-Trust Demo](https://github.com/user-attachments/assets/9a17ef2f-1c9c-4e3b-b332-16155a1251a0)
| [Agri-Trust-Presentation](https://github.com/user-attachments/assets/6d2c1729-77d6-4fa8-9302-ec2d556c460b)

## The Problem

Zimbabwe has over **93,000 registered tobacco farmers**, with more than 75,000 operating under contract farming arrangements. In this system:

- Buyers provide seeds, fertilisers, and chemicals as **input loans** before the farming season
- At harvest time, farmers sell their tobacco through **auction floors**
- Buyers recover their loans from the auction proceeds

**The problem:** Farmers have no visibility into their contracts, loans, or whether their tobacco was sold at a fair price. Many farmers cannot verify if they were paid correctly, leading to mistrust and potential exploitation.

---

## The Solution

AgriTrust is a **Digital Farmer Identity Platform** that:

1. Links every farmer to a verified **MOSIP Digital ID** via eSignet OIDC
2. Records all contracts, input loans, harvest records, and auction sales against that verified identity
3. Automatically compares auction sale prices against **TIMB official market averages**
4. Sends **SMS notifications** to farmers when their tobacco is sold — showing price, market average, and fairness status
5. Allows farmers on basic phones to check their records via **USSD** by dialling `*384*38123#`

---

## Key Features

| Feature | Description |
|---------|-------------|
| **Digital Identity** | MOSIP eSignet OIDC — one-step farmer registration + identity linking |
| **Farmer Profiles** | Full profile with photo, personal details, and linked Digital ID |
| **Contract Management** | Record and track growing contracts per farmer per season |
| **Input Loan Tracking** | Seeds, fertilisers, chemicals, cash advances with supplier info |
| **Harvest Records** | Season, grade, weight, warehouse/depot |
| **Auction Sales** | Automatic fairness comparison against TIMB market prices |
| **SMS Notifications** | Africa's Talking API — sent automatically on every auction sale |
| **USSD Access** | Farmers check records on any basic phone via `*384*38123#` |
| **Price Security** | Prices >30% below market flagged, mandatory reason required, full audit trail |
| **TIMB Webhook** | `POST /api/auction/sale` — production-ready endpoint for TIMB automatrix |

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React, CSS (Figtree font) |
| Backend | Node.js, Express |
| Database | PostgreSQL 15 |
| Digital Identity | MOSIP eSignet (OIDC, private_key_jwt) |
| SMS & USSD | Africa's Talking API |
| Infrastructure | Docker, Docker Compose |

---

## System Architecture

```
┌─────────────────────────────────────────────┐
│         AgriTrust Admin Dashboard            │
│              React — Port 3002               │
└──────────────────┬──────────────────────────┘
                   │ REST API
┌──────────────────▼──────────────────────────┐
│         AgriTrust Backend API                │
│          Node.js / Express — Port 5000       │
└────┬──────────────┬───────────┬─────────────┘
     │              │           │
┌────▼────┐  ┌──────▼──────┐  ┌▼──────────────┐
│PostgreSQL│  │MOSIP eSignet│  │Africa's Talking│
│Port 5432 │  │Port 8088    │  │SMS & USSD      │
└──────────┘  └─────────────┘  └───────────────┘
```

---

## MOSIP Digital ID Flow

```
Admin fills farmer registration form
              ↓
Farmer record saved → Farmer ID generated (e.g. AGR-6871)
              ↓
System redirects to MOSIP eSignet login page
              ↓
Farmer enters UIN + PIN
              ↓
Farmer consents to share identity claims
              ↓
eSignet returns signed JWT with MOSIP Digital ID
              ↓
AgriTrust links MOSIP ID to farmer profile
              ↓
All records permanently tied to verified Digital Identity
```

**Authentication:** OIDC Authorization Code Flow with `private_key_jwt`
**Client ID:** `agritrust-client-v2`

---

## Auction Sale & SMS Flow

```
TIMB auction sale occurs at Harare Auction Floor
              ↓
POST /api/auction/sale
(In production: called automatically by TIMB automatrix system)
              ↓
System matches farmer by Grower Number
              ↓
Compares price against TIMB official market average
              ↓
Calculates: Above Market / Fair / Below Market
              ↓
Saves sale record with full audit trail
              ↓
Sends SMS to farmer's phone via Africa's Talking
```

**SMS Example:**
```
From: AgriTrust
AgriTrust Sale Alert
Farmer: Paul Doe
Grower No: 00000
Grade: A | 500kg
Price: $3.50/kg
Total: $1750.00
Market Avg: $3.20/kg
Status: Above Market
```

---

## USSD Flow

```
Farmer dials *384*38123#
              ↓
Welcome to AgriTrust
Enter your Farmer ID: AGR-6871
              ↓
Hello Paul Doe!
1. My Sales
2. My Contracts
3. My Loans
4. My Harvest
              ↓
Farmer selects → Records shown as text on basic phone
```

---

## TIMB Market Prices (Season 2024)

| Grade | Market Average |
|-------|---------------|
| A | $3.20/kg |
| B | $2.80/kg |
| C | $2.40/kg |
| D | $1.90/kg |

---

## Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop) — must be running
- [Node.js v18+](https://nodejs.org)
- [Git](https://git-scm.com/downloads) + Git Bash (Windows)

---

## Installation

### 1. Clone the repository
```bash
git clone https://github.com/Shamainb/AgriTrust.git
cd AgriTrust
git checkout main
```

### 2. Set up eSignet (MOSIP)
eSignet is not included in this repo. Clone and start it separately:
```bash
# Contact the team for the eSignet docker-compose configuration
# Or refer to: https://github.com/mosip/esignet
```

### 3. Generate RSA key pair
```bash
mkdir keys && cd keys
openssl genrsa -out private.pem 2048
openssl rsa -in private.pem -pubout -out public.pem
node -e "const crypto=require('crypto');const fs=require('fs');const key=crypto.createPublicKey(fs.readFileSync('public.pem','utf8'));const jwk=key.export({format:'jwk'});jwk.kid='agritrust-key-1';jwk.use='sig';jwk.alg='RS256';console.log(JSON.stringify(jwk));fs.writeFileSync('public.jwk',JSON.stringify(jwk));"
cd ..
```
**Save the `n` value from the JWK output** — needed for eSignet registration.

### 4. Add your Africa's Talking key
```bash
cp .env.example .env
```
Open `.env` and paste in your own sandbox API key. Git ignores this file.

### 5. Install frontend dependencies
```bash
cd agritrust-admin && npm install && cd ..
```

---

## Running the Project

Open **3 separate Git Bash terminals:**

### Terminal 1 — eSignet (MOSIP)
```bash
cd esignet/docker-compose
docker-compose up -d
```
Wait **3 minutes** for eSignet to fully start.

### Terminal 2 — AgriTrust Backend
```bash
docker-compose up --build
```
Wait for:
```
agritrust-backend  | ✅ Database ready
agritrust-backend  | 🚀 Server running on port 5000
```

### Terminal 3 — Frontend
```bash
cd agritrust-admin
PORT=3002 npm start
```

Open browser: **http://localhost:3002**

---

## Post-Start Setup

Run after every eSignet restart. Replace `PASTE_N_VALUE` with your JWK `n` value.

### Register AgriTrust OIDC client
```bash
curl -s -X POST http://localhost:8088/v1/esignet/client-mgmt/oidc-client \
  -H "Content-Type: application/json" \
  -d "{\"requestTime\":\"$(date -u +%Y-%m-%dT%H:%M:%S.000Z)\",\"request\":{\"clientId\":\"agritrust-client-v2\",\"clientName\":\"AgriTrust\",\"relyingPartyId\":\"agritrust-rp\",\"logoUri\":\"http://localhost:3002/logo.png\",\"redirectUris\":[\"http://localhost:5000/api/mosip/callback\"],\"userClaims\":[\"name\",\"email\",\"gender\",\"phone_number\",\"birthdate\"],\"authContextRefs\":[\"mosip:idp:acr:static-code\"],\"grantTypes\":[\"authorization_code\"],\"clientAuthMethods\":[\"private_key_jwt\"],\"publicKey\":{\"kty\":\"RSA\",\"n\":\"PASTE_N_VALUE\",\"e\":\"AQAB\",\"kid\":\"agritrust-key-1\",\"use\":\"sig\",\"alg\":\"RS256\"}}}"
```

### Create test identity — Paul Doe (UIN: 8267411571, PIN: 111111)
```bash
curl -s -X POST http://localhost:8082/v1/mock-identity-system/identity \
  -H "Content-Type: application/json" \
  -d "{\"requestTime\":\"$(date -u +%Y-%m-%dT%H:%M:%S.000Z)\",\"request\":{\"individualId\":\"8267411571\",\"pin\":\"111111\",\"fullName\":[{\"language\":\"eng\",\"value\":\"Paul Doe\"}],\"gender\":[{\"language\":\"eng\",\"value\":\"Male\"}],\"dateOfBirth\":\"1996/03/02\",\"email\":\"paul@example.com\",\"phone\":\"+263777777777\",\"givenName\":[{\"language\":\"eng\",\"value\":\"Paul\"}],\"familyName\":[{\"language\":\"eng\",\"value\":\"Doe\"}],\"streetAddress\":[{\"language\":\"eng\",\"value\":\"123 Farm Road\"}],\"locality\":[{\"language\":\"eng\",\"value\":\"Harare\"}],\"region\":[{\"language\":\"eng\",\"value\":\"Mashonaland\"}],\"postalCode\":\"00263\",\"country\":[{\"language\":\"eng\",\"value\":\"ZW\"}],\"encodedPhoto\":\"data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAARCAABAAEDASIAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AJQAB/9k=\"}}"
```

### Create test identity — Takura Kura (UIN: 9876543210, PIN: 222222)
```bash
curl -s -X POST http://localhost:8082/v1/mock-identity-system/identity \
  -H "Content-Type: application/json" \
  -d "{\"requestTime\":\"$(date -u +%Y-%m-%dT%H:%M:%S.000Z)\",\"request\":{\"individualId\":\"9876543210\",\"pin\":\"222222\",\"fullName\":[{\"language\":\"eng\",\"value\":\"Takura Kura\"}],\"gender\":[{\"language\":\"eng\",\"value\":\"Male\"}],\"dateOfBirth\":\"1990/01/01\",\"email\":\"takura@example.com\",\"phone\":\"+263777777778\",\"givenName\":[{\"language\":\"eng\",\"value\":\"Takura\"}],\"familyName\":[{\"language\":\"eng\",\"value\":\"Kura\"}],\"streetAddress\":[{\"language\":\"eng\",\"value\":\"45 Farm Lane\"}],\"locality\":[{\"language\":\"eng\",\"value\":\"Marondera\"}],\"region\":[{\"language\":\"eng\",\"value\":\"Mashonaland Central\"}],\"postalCode\":\"00263\",\"country\":[{\"language\":\"eng\",\"value\":\"ZW\"}],\"encodedPhoto\":\"data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAARCAABAAEDASIAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AJQAB/9k=\"}}"
```

---

## Simulating a TIMB Auction Sale

Run this to simulate TIMB sending a sale — farmer receives SMS automatically:

```bash
curl -s -X POST http://localhost:5000/api/auction/sale \
  -H "Content-Type: application/json" \
  -d '{"grower_number":"00000","grade":"A","weight_kg":500,"price_per_kg":3.50,"floor":"Harare Auction Floor","buyer":"Tobacco Sales Ltd","sale_date":"2026-04-05","source":"timb_webhook","submitted_by":"TIMB Automatrix System"}'
```

---

## USSD Testing

Start ngrok to expose your backend:
```bash
cd ~/Downloads/ngrok-v3-stable-windows-amd64
./ngrok http 5000
```

Set USSD callback in Africa's Talking sandbox:
```
https://YOUR_NGROK_URL/api/ussd
```

Dial `*384*38123#` in the Africa's Talking simulator.

---

## Running Services

| Service | URL | Purpose |
|---------|-----|---------|
| AgriTrust Dashboard | http://localhost:3002 | Admin frontend |
| AgriTrust API | http://localhost:5000 | Backend REST API |
| eSignet Backend | http://localhost:8088 | MOSIP auth service |
| eSignet Login UI | http://localhost:3000 | MOSIP login page |
| Mock Identity | http://localhost:8082 | Test identities |
| PostgreSQL | localhost:5432 | Database |

---

## Test Farmers

| Farmer | ID | Grower No | UIN | PIN | Phone |
|--------|-----|-----------|-----|-----|-------|
| Paul Doe | AGR-6871 | 00000 | 8267411571 | 111111 | +263777777777 |
| Takura Kura | AGR-9188 | GRW-12345 | 9876543210 | 222222 | +263777777778 |

---

## API Endpoints

### Farmers
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/farmers | List all farmers |
| GET | /api/farmers/:id | Get farmer profile |
| POST | /api/farmers | Register new farmer |
| PATCH | /api/farmers/:id | Update farmer |
| DELETE | /api/farmers/:id | Delete farmer |

### Records (per farmer)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET/POST | /api/farmers/:id/contracts | Contracts |
| GET/POST | /api/farmers/:id/loans | Input loans |
| GET/POST | /api/farmers/:id/harvests | Harvest records |
| GET/POST | /api/farmers/:id/sales | Sales records |

### Auction & Webhook
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auction/sale | Record sale + notify farmer |
| GET | /api/auction/market-prices | TIMB market prices |
| GET | /api/auction/audit | Full audit trail |

### MOSIP
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/mosip/login?farmer_id= | Start OIDC flow |
| GET | /api/mosip/callback | eSignet callback |

### USSD
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/ussd | Africa's Talking USSD handler |

---

## Project Structure

```
AgriTrust/
├── agritrust-admin/              # React frontend
│   ├── public/logo.png           # AgriTrust shield logo
│   └── src/
│       ├── App.js                # Routes
│       ├── index.css             # Global styles
│       └── pages/
│           ├── Dashboard.jsx         # Farmers directory
│           ├── FarmerProfile.jsx     # Full profile + records
│           ├── RegisterFarmer.jsx    # Registration form
│           ├── RegisterSuccess.jsx   # Post-registration
│           └── RegisterError.jsx     # Error page
│
├── backend/                      # Node.js backend
│   ├── server.js                 # Express app + routes
│   ├── poller.js                 # Auto-poller (every hour)
│   ├── Dockerfile
│   ├── routes/
│   │   ├── farmers.js            # Farmer CRUD + photo upload
│   │   ├── contracts.js          # Contract management
│   │   ├── loans.js              # Input loan tracking
│   │   ├── harvests.js           # Harvest records
│   │   ├── sales.js              # Sales records
│   │   ├── auction.js            # Auction + webhook + audit
│   │   ├── ussd.js               # USSD menu handler
│   │   ├── documents.js          # Document uploads
│   │   └── mosip.routes.js       # MOSIP OIDC routes
│   ├── controllers/
│   │   └── mosip.controller.js   # OIDC callback handler
│   └── services/
│       ├── mosip.service.js      # eSignet OIDC service
│       └── sms.service.js        # Africa's Talking SMS
│
├── keys/                         # RSA key pair (gitignored)
├── docker-compose.yml            # Backend + PostgreSQL
├── README.md                     # This file
├── STARTUP_GUIDE.md              # Quick start guide
└── PARTNER_SETUP.md              # Setup for new machine
```

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| "Client ID is invalid" | Re-run OIDC client registration curl |
| "Please Enter Valid Individual ID" | Re-run mock identity curl commands |
| "Authentication limit reached" | Create new identity with different UIN |
| Backend not starting | Check Docker Desktop is running |
| Port 3000 conflict | Run frontend on `PORT=3002` |
| USSD not working | Check ngrok is running, verify callback URL |
| SMS not showing | Add phone to Africa's Talking simulator |
| eSignet data wiped | Use `docker-compose down` NOT `docker-compose down -v` |

---

## Known limits

This is a hackathon prototype, for local use with made-up data. Before real use it would need:

- Sign-in and roles for the admin dashboard and API, which are open today
- A signature check on the auction webhook
- Requests limited to the dashboard's own address (CORS currently allows any)
- Strong database passwords, kept outside the code

---

## Team

- **Shamain Bhengesa**
- **Nomsa N Goba**
- **Geraldine C Makaza**

---

**Top 2 in Southern Africa, Africa Digital ID Hackathon 2026.**

*Built for MOSIP Hackathon 2026 — Digital Identity for Financial Inclusion in Africa* 
