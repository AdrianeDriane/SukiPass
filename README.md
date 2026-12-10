# SukiPass

Digital stamp cards for Philippine shops. A Business sets up its Card, a Member adds it to their Wallet by scanning a Join QR, and Stamps and Points land on the phone the moment the counter gives them.

Two apps on one local MongoDB, all running on the presenter's laptop:

| App | Folder | Port |
| --- | --- | --- |
| Web (Next.js, Tailwind v4) | `web/` | 3000 |
| API (Express, MongoDB) | `api/` | 4000 |

## Run it

Full setup, including MongoDB, the hotspot and the firewall, is in [docs/local-demo-setup.md](docs/local-demo-setup.md).

```sh
npm install
cp api/.env.example api/.env              # then set JWT_SECRET
cp web/.env.example web/.env.local        # then set the laptop's IP
npm run seed                              # wipe and reseed the demo
npm run dev                               # API and web, both on every network interface
```

On stage, use production mode for the web app: `npm run build -w web && npm run start -w web`, plus `npm run start -w api`.

Seeded owner logins: `gupit@sukipass.demo`, `tinta@sukipass.demo` and `tsaa@sukipass.demo`, all with the password `suki1234`. Kapé Tayo isn't seeded: its logo is in [demo/](demo/) for the live onboarding.

## Tests

```sh
npm test         # API tests over HTTP, against the sukipass_test database on the local MongoDB
npm run typecheck
```
