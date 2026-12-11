# SukiPass

Digital stamp cards for Philippine shops. A Business sets up its Card, a Member adds it to their Wallet by scanning a Join QR, and Stamps and Points land on the phone the moment the counter gives them.

Two apps on one local MongoDB, all running on the presenter's laptop:

| App | Folder | Port |
| --- | --- | --- |
| Web (Next.js, Tailwind v4) | `web/` | 3000 |
| API (Express, MongoDB) | `api/` | 4000 |

## Run it

Full setup, including MongoDB, the hotspot and the firewall, is in [docs/local-demo-setup.md](docs/local-demo-setup.md).

**On a new laptop, start with [DEMO-DAY.md](DEMO-DAY.md):** installs, run commands, a full happy-path test and the pitch script. The slides that go around the live demo are in [pitch/](pitch/).

```sh
npm install
cp api/.env.example api/.env              # then set JWT_SECRET
cp web/.env.example web/.env.local        # then set the laptop's IP
npm run seed                              # wipe and reseed the demo
npm run dev                               # API and web, both on every network interface
```

On stage, use production mode for the web app: `npm run build -w web && npm run start -w web`, plus `npm run start -w api`.

Seeded owner logins: `gupit@sukipass.demo`, `tinta@sukipass.demo` and `tsaa@sukipass.demo`, all with the password `suki1234`. Kapé Tayo isn't seeded: its logo is in [demo/](demo/) for the live onboarding.

The seed also creates Bea Santos (`0917 555 0123`, code `123456`) with her three Cards in their starting states, and 24 other Members with 4 weeks of Gupit Kanto history for its dashboard. The history's dates count back from when the seed runs, so run it on demo morning. Ids are fixed, so Bea stays signed in on the iPhone across a reseed.

## Tests

```sh
npm test         # API tests over HTTP, against the sukipass_test database on the local MongoDB
npm run typecheck
```
