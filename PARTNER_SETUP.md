# AgriTrust — Setup Guide for New Machine

## Step 1 — Install Required Software

- **Docker Desktop**: https://www.docker.com/products/docker-desktop
- **Node.js (v18+)**: https://nodejs.org
- **Git**: https://git-scm.com/downloads

After installing Docker Desktop, make sure it is **running** (whale icon in taskbar).

---

## Step 2 — Clone the Repository

```bash
cd ~
mkdir projects && cd projects
git clone https://github.com/Shamainb/AgriTrust.git
cd AgriTrust
git checkout main
```

---

## Step 3 — Generate Keys

```bash
cd ~/projects/AgriTrust
mkdir keys && cd keys
openssl genrsa -out private.pem 2048
openssl rsa -in private.pem -pubout -out public.pem
node -e "const crypto=require('crypto');const fs=require('fs');const key=crypto.createPublicKey(fs.readFileSync('public.pem','utf8'));const jwk=key.export({format:'jwk'});jwk.kid='agritrust-key-1';jwk.use='sig';jwk.alg='RS256';console.log(JSON.stringify(jwk));fs.writeFileSync('public.jwk',JSON.stringify(jwk));"
cd ..
```
Save the `n` value from the JWK output — needed in Step 6.

---

## Step 4 — Install Frontend Dependencies

```bash
cd ~/projects/AgriTrust/agritrust-admin
npm install
```

---

## Step 5 — Start Everything

### Terminal 1 — eSignet
```bash
cd ~/projects/AgriTrust/esignet/docker-compose
docker-compose up -d
```
Wait **3 minutes**.

### Terminal 2 — Backend
```bash
cd ~/projects/AgriTrust
docker-compose up --build
```
Wait for `🚀 Server running on port 5000`

### Terminal 3 — Frontend
```bash
cd ~/projects/AgriTrust/agritrust-admin
PORT=3002 npm start
```

---

## Step 6 — Register AgriTrust with eSignet

Replace `PASTE_YOUR_N_VALUE` with your `n` value from Step 3:

```bash
curl -s -X POST http://localhost:8088/v1/esignet/client-mgmt/oidc-client \
  -H "Content-Type: application/json" \
  -d "{\"requestTime\":\"$(date -u +%Y-%m-%dT%H:%M:%S.000Z)\",\"request\":{\"clientId\":\"agritrust-client-v2\",\"clientName\":\"AgriTrust\",\"relyingPartyId\":\"agritrust-rp\",\"logoUri\":\"http://localhost:3002/logo.png\",\"redirectUris\":[\"http://localhost:5000/api/mosip/callback\"],\"userClaims\":[\"name\",\"email\",\"gender\",\"phone_number\",\"birthdate\"],\"authContextRefs\":[\"mosip:idp:acr:static-code\"],\"grantTypes\":[\"authorization_code\"],\"clientAuthMethods\":[\"private_key_jwt\"],\"publicKey\":{\"kty\":\"RSA\",\"n\":\"PASTE_YOUR_N_VALUE\",\"e\":\"AQAB\",\"kid\":\"agritrust-key-1\",\"use\":\"sig\",\"alg\":\"RS256\"}}}"
```

Expected response:
```json
{"response":{"clientId":"agritrust-client-v2","status":"ACTIVE"},"errors":[]}
```

---

## Step 7 — Create Mock Identities

### Paul Doe (UIN: 8267411571, PIN: 111111)
```bash
curl -s -X POST http://localhost:8082/v1/mock-identity-system/identity \
  -H "Content-Type: application/json" \
  -d "{\"requestTime\":\"$(date -u +%Y-%m-%dT%H:%M:%S.000Z)\",\"request\":{\"individualId\":\"8267411571\",\"pin\":\"111111\",\"fullName\":[{\"language\":\"eng\",\"value\":\"Paul Doe\"}],\"gender\":[{\"language\":\"eng\",\"value\":\"Male\"}],\"dateOfBirth\":\"1996/03/02\",\"email\":\"paul@example.com\",\"phone\":\"+263777777777\",\"givenName\":[{\"language\":\"eng\",\"value\":\"Paul\"}],\"familyName\":[{\"language\":\"eng\",\"value\":\"Doe\"}],\"streetAddress\":[{\"language\":\"eng\",\"value\":\"123 Farm Road\"}],\"locality\":[{\"language\":\"eng\",\"value\":\"Harare\"}],\"region\":[{\"language\":\"eng\",\"value\":\"Mashonaland\"}],\"postalCode\":\"00263\",\"country\":[{\"language\":\"eng\",\"value\":\"ZW\"}],\"encodedPhoto\":\"data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAARCAABAAEDASIAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AJQAB/9k=\"}}"
```

### Takura Kura (UIN: 9876543210, PIN: 222222)
```bash
curl -s -X POST http://localhost:8082/v1/mock-identity-system/identity \
  -H "Content-Type: application/json" \
  -d "{\"requestTime\":\"$(date -u +%Y-%m-%dT%H:%M:%S.000Z)\",\"request\":{\"individualId\":\"9876543210\",\"pin\":\"222222\",\"fullName\":[{\"language\":\"eng\",\"value\":\"Takura Kura\"}],\"gender\":[{\"language\":\"eng\",\"value\":\"Male\"}],\"dateOfBirth\":\"1990/01/01\",\"email\":\"takura@example.com\",\"phone\":\"+263777777778\",\"givenName\":[{\"language\":\"eng\",\"value\":\"Takura\"}],\"familyName\":[{\"language\":\"eng\",\"value\":\"Kura\"}],\"streetAddress\":[{\"language\":\"eng\",\"value\":\"45 Farm Lane\"}],\"locality\":[{\"language\":\"eng\",\"value\":\"Marondera\"}],\"region\":[{\"language\":\"eng\",\"value\":\"Mashonaland Central\"}],\"postalCode\":\"00263\",\"country\":[{\"language\":\"eng\",\"value\":\"ZW\"}],\"encodedPhoto\":\"data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAARCAABAAEDASIAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AJQAB/9k=\"}}"
```

---

## Step 8 — Open the App

```
http://localhost:3002
```

---

## Running Services

| Service | URL |
|---------|-----|
| AgriTrust Dashboard | http://localhost:3002 |
| AgriTrust API | http://localhost:5000 |
| eSignet Backend | http://localhost:8088 |
| eSignet Login UI | http://localhost:3000 |
| Mock Identity | http://localhost:8082 |

---

## Important Notes

- **Keys are not shared** — each machine generates its own keys
- **Always use `docker-compose down`** — never `docker-compose down -v`
- **eSignet takes 3 minutes** to start — be patient before registering the client

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| "Client ID is invalid" | Re-run Step 6 |
| "Please Enter Valid Individual ID" | Re-run Step 7 |
| Backend not starting | Check Docker Desktop is running |
| Port 3000 conflict | Run frontend on `PORT=3002` |