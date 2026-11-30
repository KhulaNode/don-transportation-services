# The Don Transportation Services

## Run locally

Use Node.js 20 or newer. Install dependencies and create a local environment file:

```sh
npm ci
cp -n .env.example .env
npm start
```

Fill in `SMTP_PASSWORD` in `.env`. The contact form sends formatted enquiries to `EMAIL_FROM_ADDRESS`. The customer's email is set as Reply-To when supplied.

## Run with Docker Compose

Compose reads SMTP settings from the local `.env` file at container runtime. The file is ignored by Git and excluded from the image build context.

```sh
cp -n .env.example .env
# Fill in SMTP_PASSWORD in .env
docker compose up -d --build
docker compose port web 3000
```

Open the printed localhost port. Form submissions are delivered through the configured SMTP server; the website does not expose SMTP credentials to the browser.
