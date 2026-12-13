# Samadhan

Samadhan is an independent consumer assistance platform for Indian consumers. It finds unresolved refunds, builds each case from records, asks only for information that changes the outcome, and pursues recovery after the consumer authorises the work.

Tagline: Your money. Your rights. Our responsibility.

Samadhan is not a government service.

## What you can do

1. Open the app and choose the demonstration mailbox if Gmail credentials are not configured.
2. Review discovered claims on Overview and Discover.
3. Answer the confirmation question when receipt cannot be verified from email.
4. Approve the recovery plan. Outreach is recorded for a controlled demonstration recipient and is not sent to a real merchant.
5. Simulate a merchant approval, then confirm whether the refund arrived.
6. Check Overview again. Recovered money is counted only after receipt is confirmed.
7. If the organisation rejects the claim, approve a grievance dossier. Samadhan prepares it and does not file it with any portal.
8. On Discover, check for new mail. Later demonstration messages update matching cases, and a processed refund still waits for your confirmation.
9. On Overview, advance the demonstration clock to review scheduled follow-ups. Assisted mode asks before a follow-up is recorded.
10. In Settings, choose Hindi to change navigation, page titles, and recovery labels.
11. Choose the household plan, add a person by name, and share only the cases you want them to see. No invitation is emailed and no payment is taken.
12. Connect demonstration Outlook or WhatsApp. Both store sample messages. Recorded notes stay inside Samadhan.
13. After a dossier is prepared, record a filing pack. It is stored here and is not submitted to any portal.
14. Speak a question to the assistant when the browser allows it. The transcript stays in the page.
15. Read in-app notices in the action centre. Gmail push is not used.

Other pages cover cases, the action centre, the assistant, connections, activity, settings, evaluation, and the design system.

## Run locally

```bash
npm install
npm run dev
```

The development server should listen on an uncommon port, for example:

```bash
npx next dev -H 127.0.0.1 -p 43147
```

Local data is stored in `.pglite/` when `DATABASE_URL` is unset.

## Production

Run the production build with `npm run build` and `npm start`. The published app uses its own Postgres database. A signed-out visitor sees a sign-in screen and cannot open the ledger. Sample claims appear only after someone who is signed in chooses the demonstration mailbox.

This release is ready to run privately. Gmail, OpenAI, live Outlook, live WhatsApp, portal filing, and card payments stay off. Do not point it at a real inbox until the deployment is private and a separate test mailbox exists.

## Credentials

This release uses the demonstration mailbox, demonstration Outlook, and demonstration WhatsApp. Gmail and OpenAI stay disconnected. Connect Gmail does not start a live mailbox import, and case details are not sent to a model. No email, WhatsApp message, or portal filing leaves Samadhan.

Outreach is recorded for `demo-merchant@samadhan.local` after the consumer approves it. It is not sent to a real merchant.

If token encryption is needed later, `TOKEN_ENCRYPTION_KEY` must come from the environment. The key is not stored in the database.

## Checks

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Design

The interface follows Samadhan Design System v1.0: Figtree, institutional ultramarine, warm paper surfaces, and structured claim ledgers.
