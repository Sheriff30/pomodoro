# pomodoro

A pomodoro clock that knows what the time was for, alone or in a room with friends.

**Live:** https://pomodoro-iota-black-21.vercel.app

## What it does

- The clock: work, short break, long break after four, in three fonts and three colours. The space bar starts and stops it
- What the time is for: tasks, a guess of how many pomodoros each takes, and what it really took
- **Focus together:** open a room, send the link, and everybody has the same clock, with who is there and what they are on
- The week: hours by day beside the week before, where they went, the hours of the day that work best, and how good the plans are
- A bell, a notification, the next one starting by itself, and a small window that stays above the others

## How it is built

- Vue 3.5, Vue Router, TypeScript, Vite, Tailwind CSS 4 and Reka UI
- Supabase for accounts and data. The key in `.env.production` is the project's public one, made to be seen: Row Level Security is what protects the data.
- TanStack Query for what the server knows, Pinia for who is signed in
- English and Arabic, light and dark
- **Nothing counts down.** A running clock is only the moment it ends, so a sleeping laptop or a slowed-down tab can't make it late; a worker wakes the page on time
- **Two open tabs keep one pomodoro once:** the moment it ended is its key in the database
- **A room goes by the server's clock.** Every answer says what time it is there, and each screen corrects for its own computer. A change is taken only from the state it was made from, so of two people at once one is heard
- **Rooms can't be listed:** the tables are closed, and a function answers whoever knows the code
- **The design** is a Frontend Mentor challenge, followed closely; the tasks, the rooms and the report are ours

## Run it

```bash
pnpm install
cp .env.example .env   # your Supabase project's URL and publishable key
pnpm dev
```

Run `supabase/migrations` on the project, add the `pomodoro` schema under **Settings → Data API → Exposed schemas**, and turn on **Authentication → Sign In / Up → Allow anonymous sign-ins** for the demo.

`pnpm check` runs the formatting, lint, type and test checks.
