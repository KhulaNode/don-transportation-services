# The Don Transportation Services

The website's contact enquiry form collects a name, phone number, optional email address, service category, and message. It sends an email to `EMAIL_FROM_ADDRESS` through Foundermail SMTP. The visitor's email, when supplied, is used as Reply-To. A successful form submission means the SMTP server accepted the message; check the mailbox to confirm delivery. Online bookings use the embedded KhulaSync calendar, with a direct booking-page link below it if the embed does not load. Custom requests can use the enquiry form.

## Dokploy Compose deployment

Deploy `docker-compose.yml` and route traffic to the `web` service on port `80`. Add these variables to **this website's** Dokploy Compose environment:

```env
EMAIL_ADAPTER=smtp
EMAIL_FROM_NAME=The Don Transportation Services
EMAIL_FROM_ADDRESS=info@thedontransportationservices.co.za
SMTP_HOST=smtp.foundermail.mx
SMTP_PORT=587
SMTP_USERNAME=info@thedontransportationservices.co.za
SMTP_PASSWORD=<the Foundermail SMTP password>
```

`SMTP_PASSWORD` is the only value in this example that must come from your Foundermail account. Dokploy variables for the separate Don Mail stack are not shared with the website stack. The password is passed only to the `api` container; the browser does not receive it.

For a local check, copy `.env.example` to `.env`, fill in `SMTP_PASSWORD`, then run `docker compose up -d --build`. Open `http://localhost:8080` and submit a test enquiry.
