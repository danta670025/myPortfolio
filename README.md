# myPortfolio

This repository contains a static portfolio site with a small Node/Express backend that accepts quote requests and emails them using SMTP.

Quick local run

1. Create a `.env` file in the project root with your SMTP and runtime variables (do NOT commit `.env`):

```
SMTP_HOST=smtp.example.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=you@example.com
SMTP_PASS=your_smtp_password
TO_EMAIL=you@example.com
PORT=3000
NODE_ENV=development
FROM_NAME="Danta's Portfolio"
FROM_EMAIL=you@example.com
```

2. Install and start locally:

```bash
npm install
npm start
```

3. Visit `http://localhost:3000/services.html` and submit the form to test.

Deployment notes (Render)

- Create a new Web Service on Render and connect this repo.
- Set the environment variables in the Render dashboard (do not upload `.env`).
- Start command: `npm start` (already configured in `package.json`).

Security

- `.env` is listed in `.gitignore`. Do not commit secrets. If secrets were ever pushed, rotate them immediately.
