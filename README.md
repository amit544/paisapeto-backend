# Paisapeeto Backend

Node/Express API for the Paisapeeto coupon app.

## Features

- Mobile/password registration and login with JWT auth
- Guest users can view public coupons
- Logged-in users can view public coupons plus their own private coupons
- Admin users can publish public/exclusive coupons
- Admin users can manage master brands
- Normal users save personal coupons by selecting a master brand, entering a coupon code, and adding an expiry date

## Run Locally

```bash
npm install
npm run migrate
npm run seed
npm start
```

The server listens on `http://localhost:4000` by default.

## Main Endpoints

- `POST /auth/register` - register a new user
- `POST /auth/login` - login and receive a JWT
- `GET /me` - get the current user profile
- `GET /coupons` - guest sees public coupons; logged-in user sees public plus personal coupons
- `GET /coupons?mine=true` - logged-in user sees only their personal coupons
- `POST /coupons` - create a coupon; admins may publish public coupons, normal users create private coupons from master brands
- `POST /coupons/:id/use` - mark a coupon used
- `GET /search?q=` - search visible coupons and brands
- `GET /brands` - list active master brands
- `POST /brands` - admin-only create master brand

## Data Model

Data is stored through Sequelize. PostgreSQL is the default database, with SQLite available for local development by setting:

```bash
DB_CLIENT=sqlite
DB_FILENAME=dev.sqlite3
```

Master brands are stored in `master_brands` and include `name`, `logo`, `url`, `affiliate_url`, and `active`.
