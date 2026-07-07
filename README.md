# MealPlan

Shared weekly meal planner for two. Built with Next.js, Supabase, and Vercel.

## First-time setup

### 1. Supabase

1. Go to [supabase.com](https://supabase.com) and create a free project.
2. In the left sidebar go to **SQL Editor**, paste the entire contents of `supabase/migrations/001_initial.sql` and click **Run**.
3. Go to **Project Settings → API** and copy:
   - Project URL
   - `anon` public key

### 2. Local dev

```bash
cp .env.local.example .env.local
# Fill in your Supabase URL and anon key in .env.local

npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 3. Deploy to Vercel (free)

1. Push this folder to a GitHub repo.
2. Go to [vercel.com](https://vercel.com), import the repo.
3. Add environment variables (same as `.env.local`):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Deploy. Every push to `main` auto-deploys.

### 4. Set up your household

1. Both of you register at the app URL.
2. One of you goes to **Settings → Create household**.
3. Then enter your partner's email under **Invite partner** to link the accounts.

## How to use

- **Meals** — add all your favourite meals with ingredients and macros. Use the "Lookup" button on any ingredient to auto-fill nutrition from Open Food Facts.
- **Planner** — assign meals to each day. Hit **Auto-generate week** to fill the grid randomly (no repeats).
- **Grocery list** — generated live from the week's plan. Check items off as you shop, or copy the whole list to clipboard.

---

## Dev notes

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
