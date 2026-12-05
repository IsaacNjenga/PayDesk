# PayDesk frontend

The merchant sign-in and registration forms use the PayDesk API. Merchant accounts are created as active accounts for this starter flow; email verification is not currently required. The dashboard, payment links, and transactions pages use sample data for UI testing. Creating a payment link only adds a local preview entry; payment-link processing and Paystack checkout are not connected yet.

## Run locally

Start the backend and frontend in separate terminals:

```sh
cd backend
npm run dev
```

```sh
cd frontend
npm run dev
```

The frontend defaults to `http://localhost:3001/api`. To override it, set `VITE_API_URL` in the frontend environment, for example `VITE_API_URL=http://localhost:3001/api`.

The backend reads its MongoDB connection, JWT, email, Redis, and frontend-origin settings from `backend/.env`. Keep credentials private and do not commit them.

## Checks

```sh
cd backend
npm run build
```

```sh
cd frontend
npm run lint
npm run build
```
