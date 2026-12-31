# AgriTrust — Quick Start Guide

## Every Time You Start the Project

Open **3 separate Git Bash terminals:**

### Terminal 1 — Start eSignet
```bash
cd ~/projects/AgriTrust/esignet/docker-compose
docker-compose up -d
```
Wait **3 minutes** before continuing.

### Terminal 2 — Start Backend
```bash
cd ~/projects/AgriTrust
docker-compose up --build
```
Wait for:
```
agritrust-backend  | ✅ Database ready
agritrust-backend  | 🚀 Server running on port 5000
```

### Terminal 3 — Start Frontend
```bash
cd ~/projects/AgriTrust/agritrust-admin
PORT=3002 npm start
```

Open browser: **http://localhost:3002**

---

## After Every eSignet Restart

### Re-register OIDC client
Replace `PASTE_N_VALUE` with the `n` value from your own key (see README, step 3).
```bash
curl -s -X POST http://localhost:8088/v1/esignet/client-mgmt/oidc-client \
  -H "Content-Type: application/json" \
  -d "{\"requestTime\":\"$(date -u +%Y-%m-%dT%H:%M:%S.000Z)\",\"request\":{\"clientId\":\"agritrust-client-v2\",\"clientName\":\"AgriTrust\",\"relyingPartyId\":\"agritrust-rp\",\"logoUri\":\"http://localhost:3002/logo.png\",\"redirectUris\":[\"http://localhost:5000/api/mosip/callback\"],\"userClaims\":[\"name\",\"email\",\"gender\",\"phone_number\",\"birthdate\"],\"authContextRefs\":[\"mosip:idp:acr:static-code\"],\"grantTypes\":[\"authorization_code\"],\"clientAuthMethods\":[\"private_key_jwt\"],\"publicKey\":{\"kty\":\"RSA\",\"n\":\"PASTE_N_VALUE\",\"e\":\"AQAB\",\"kid\":\"agritrust-key-1\",\"use\":\"sig\",\"alg\":\"RS256\"}}}"
```

### Re-create Paul Doe mock identity
```bash
curl -s -X POST http://localhost:8082/v1/mock-identity-system/identity \
  -H "Content-Type: application/json" \
  -d "{\"requestTime\":\"$(date -u +%Y-%m-%dT%H:%M:%S.000Z)\",\"request\":{\"individualId\":\"8267411571\",\"pin\":\"111111\",\"fullName\":[{\"language\":\"eng\",\"value\":\"Paul Doe\"}],\"gender\":[{\"language\":\"eng\",\"value\":\"Male\"}],\"dateOfBirth\":\"1996/03/02\",\"email\":\"paul@example.com\",\"phone\":\"+263777777777\",\"givenName\":[{\"language\":\"eng\",\"value\":\"Paul\"}],\"familyName\":[{\"language\":\"eng\",\"value\":\"Doe\"}],\"streetAddress\":[{\"language\":\"eng\",\"value\":\"123 Farm Road\"}],\"locality\":[{\"language\":\"eng\",\"value\":\"Harare\"}],\"region\":[{\"language\":\"eng\",\"value\":\"Mashonaland\"}],\"postalCode\":\"00263\",\"country\":[{\"language\":\"eng\",\"value\":\"ZW\"}],\"encodedPhoto\":\"data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAARCAABAAEDASIAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AJQAB/9k=\"}}"
```

### Re-create Takura Kura mock identity
```bash
curl -s -X POST http://localhost:8082/v1/mock-identity-system/identity \
  -H "Content-Type: application/json" \
  -d "{\"requestTime\":\"$(date -u +%Y-%m-%dT%H:%M:%S.000Z)\",\"request\":{\"individualId\":\"9876543210\",\"pin\":\"222222\",\"fullName\":[{\"language\":\"eng\",\"value\":\"Takura Kura\"}],\"gender\":[{\"language\":\"eng\",\"value\":\"Male\"}],\"dateOfBirth\":\"1990/01/01\",\"email\":\"takura@example.com\",\"phone\":\"+263777777778\",\"givenName\":[{\"language\":\"eng\",\"value\":\"Takura\"}],\"familyName\":[{\"language\":\"eng\",\"value\":\"Kura\"}],\"streetAddress\":[{\"language\":\"eng\",\"value\":\"45 Farm Lane\"}],\"locality\":[{\"language\":\"eng\",\"value\":\"Marondera\"}],\"region\":[{\"language\":\"eng\",\"value\":\"Mashonaland Central\"}],\"postalCode\":\"00263\",\"country\":[{\"language\":\"eng\",\"value\":\"ZW\"}],\"encodedPhoto\":\"data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAARCAABAAEDASIAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AJQAB/9k=\"}}"
```

---

## Simulate a TIMB Auction Sale

```bash
curl -s -X POST http://localhost:5000/api/auction/sale \
  -H "Content-Type: application/json" \
  -d '{"grower_number":"00000","grade":"A","weight_kg":500,"price_per_kg":3.50,"floor":"Harare Auction Floor","buyer":"Tobacco Sales Ltd","sale_date":"2026-04-05","source":"timb_webhook","submitted_by":"TIMB Automatrix System"}'
```

---

## Useful DB Commands

```bash
# View all farmers
docker exec -it agritrust-db psql -U postgres -d agritrust -c "SELECT farmer_id, name, mosip_linked FROM farmers;"

# Clear all sales
docker exec -it agritrust-db psql -U postgres -d agritrust -c "DELETE FROM sales;"

# Capitalize farmer names
docker exec -it agritrust-db psql -U postgres -d agritrust -c "UPDATE farmers SET name = INITCAP(name);"

# Reset MOSIP link
docker exec -it agritrust-db psql -U postgres -d agritrust -c "UPDATE farmers SET mosip_id=NULL, mosip_linked=FALSE WHERE farmer_id='AGR-6871';"
```

---

## Stopping the Project

```bash
# Stop backend
cd ~/projects/AgriTrust
docker-compose down

# Stop eSignet
cd ~/projects/AgriTrust/esignet/docker-compose
docker-compose down
```

**Never use `docker-compose down -v`** — this wipes eSignet data and you'll need to re-register everything.

---

## USSD Testing

Start ngrok:
```bash
cd ~/Downloads/ngrok-v3-stable-windows-amd64
./ngrok http 5000
```

Set callback in Africa's Talking sandbox:
```
https://YOUR_NGROK_URL/api/ussd
```

Dial `*384*38123#` in simulator.