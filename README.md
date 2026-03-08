# OnlineBouquet

OnlineBouquet is a React + Express + MongoDB commerce app with:
- product catalog, search, filters, detail pages
- cart, wishlist, checkout, promo/gift cards
- reviews and order tracking
- authentication and admin analytics

## Local Development

1. Create `.env` from `.env.example`.
2. Start MongoDB locally.
3. Run backend:
   - `npm run server`
4. Run frontend:
   - `npm start`

## Production Hardening Included

- `helmet` security headers
- CORS allow-list via `CORS_ORIGIN`
- request rate limiting via `express-rate-limit`
- request validation via `express-validator`
- JWT authentication for protected routes
- bcrypt password hashing
- admin-only middleware for admin/notification/analytics APIs

## Key Environment Variables

- `MONGODB_URI`
- `JWT_SECRET`
- `CORS_ORIGIN`
- `RATE_LIMIT_WINDOW_MS`
- `RATE_LIMIT_MAX`
- `PAYMENT_PROVIDER`
- `PAYMENT_REDIRECT_URL`
- `NOTIFY_EMAIL`

## Docker Production Stack

Run full stack (web + api + mongo):

- `npm run prod:up`

Stop stack:

- `npm run prod:down`

Compose file:
- [docker-compose.production.yml](/c:/Users/Maisa/onlinebuquet/docker-compose.production.yml)

## Admin Access

Register using:
- `admin@onlinebouquet.com`

That account is assigned admin role automatically by backend logic.
