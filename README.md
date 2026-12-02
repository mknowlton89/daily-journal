This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Telemetry

Error reports and product events are off unless the environment variables below are set. A self-hosted copy sends nothing until someone adds them.

| Variable | Purpose |
| --- | --- |
| `SENTRY_DSN` | Server error reports |
| `NEXT_PUBLIC_SENTRY_DSN` | Browser error reports. Use the same DSN. |
| `GROWTHBOOK_CLIENT_KEY` | Product events for the managed warehouse |
| `GROWTHBOOK_INGEST_HOST` | Warehouse ingest host. Defaults to `https://us-east-1.gb-ingest.com`. Use `https://eu-west-1.gb-ingest.com` if the warehouse region is EU. |

`GROWTHBOOK_API_HOST` (`https://cdn.growthbook.io`) is the feature-flag CDN. Product events go to the ingest host, not the CDN.

## Subscriptions

One plan: $2.99 a month or $29 a year. Signing up starts a 14-day trial on the monthly price and does not ask for a card. The Customer Portal switches to yearly, adds a card, or cancels. If the trial ends with no card, Stripe cancels the subscription and the journal becomes read-only. Starting again uses Stripe Checkout, collects a card, and does not include another trial. Until `STRIPE_SECRET_KEY` is set, writing stays open, so a copy without billing configured does not become read-only.

| Variable | Purpose |
| --- | --- |
| `STRIPE_SECRET_KEY` | Secret key. Turns licensing on. |
| `STRIPE_PRICE_MONTHLY` | Price id for $2.99 a month |
| `STRIPE_PRICE_YEARLY` | Price id for $29 a year |
| `STRIPE_WEBHOOK_SECRET` | Signing secret for `POST /api/stripe/webhook` |
| `STRIPE_PORTAL_CONFIGURATION` | Customer Portal configuration. Optional. Uses Stripe’s default portal when unset. |

A canceled, unpaid, or missing subscription can still view, export, and delete entries. Creating or editing text is blocked. A failed card stays writable until Stripe cancels the subscription. There is no second trial after a subscription has existed. Deleting an account cancels the Stripe subscription.

Events are `signup`, `entry_created` (the first time a day gets text, not every autosave), `entry_deleted`, `journal_exported`, `account_deleted`, `prompt_created`, `prompt_deleted`, `prompt_starred`, `prompt_unstarred`, and `page_view`. They include the internal user id and a page type such as `home` or `day`. They do not include names, email addresses, entry text, prompt text, or the calendar date.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
