# Technoholic 6.0

React and Vite site for the Technoholic festival, with the registration bot at
`public/registration-bot.html`.

## Run locally

```bash
npm install
npm run dev
```

Create a production build with `npm run build`, or preview it with
`npm run preview`.

## Registration bot

The floating chat button and **Register now** open the registration bot. It
collects a student's name, phone, email, college, and event, then assigns an
event ID: Project Expo (`T6001`), Reel Making (`R6001`), Agent (`A6001`), or
Poster (`P6001`).

College names come from the supplied PR college list. Names, email addresses,
college choices, and event selections are checked before a registration is
saved. Phone numbers must be 10 digits and start with 6–9. Project Expo is a
team event: the registrant is recorded as team leader, then enters the other
member names. The remaining events are individual registrations. Team details
are shown in the admin list and included in CSV exports.

Registration records are encrypted and saved in the browser's local storage.
They stay on that device and are not shared or synced to a server. To open the
admin dashboard, type `/admin` in the chat and enter the admin credentials. The
credentials are not stored in this repository.

## Deployment

The GitHub Actions workflow builds and publishes the site to GitHub Pages when
changes reach `main`. Vercel deployments follow the branch configured in the
Vercel project.

`vite.config.js` uses `base: './'` so asset paths work on GitHub Pages project
sites as well as custom domains.
