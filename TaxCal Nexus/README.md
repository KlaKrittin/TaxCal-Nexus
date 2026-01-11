# Thai Tax Calculator Walkthrough

The Thai Tax Calculator is a MERN stack application that calculates Personal Income Tax based on progressive tax rates.

## Features
- **Interactive Form**: Calculate tax instantly.
- **Detailed Breakdown**: See how tax is calculated per bracket.
- **Tax Rules**: Implements 2025 Thai Personal Income Tax rates.

## How to Run

### Prerequisite
Ensure MongoDB is running locally on port `27017`.

### 1. Start the Server
Open a terminal in the `server` directory:
```bash
cd server
npm run dev
# Server runs on http://localhost:5000
```

### 2. Start the Client
Open a terminal in the `client` directory:
```bash
cd client
npm run dev
# Client runs on http://localhost:5173
```

### 3. Open in Browser
Visit [http://localhost:5173](http://localhost:5173) to use the calculator.
- **Login**: You'll be redirected to `/login`.
- **Register**: Click "Register" to create an account first.

## Verification
- **Auth**: Register a user "test" / "pass". Login with same creds.
- **Income limit**: Input 500,000 THB. Result should be 17,500 THB (assuming 0 deductions).
- **Tax Free**: Input 150,000 THB. Result should be 0 THB.

## Screenshots
(Add screenshots here after running)
