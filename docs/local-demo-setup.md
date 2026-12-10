# Local demo setup

How to run SukiPass for the live demo. Everything runs on one laptop: the Next.js web app, the Express API and MongoDB. The phone joins over a shared hotspot. Nothing is deployed.

| Piece | Where it runs | Address |
| --- | --- | --- |
| Web (Next.js) | laptop, port 3000 | `http://localhost:3000` on the laptop, `http://<laptop-ip>:3000` on the phone |
| API (Express) | laptop, port 4000 | `http://<laptop-ip>:4000` |
| MongoDB | laptop, port 27017 | `mongodb://127.0.0.1:27017/sukipass` (the API only, never exposed) |
| Image uploads | laptop disk, `api/uploads/<kind>/` | `http://<laptop-ip>:4000/uploads/<kind>/<file>` |

## 1. Local MongoDB (one-time)

- [ ] Download **MongoDB Community Server** for Windows (`.msi`) from https://www.mongodb.com/try/download/community.
- [ ] Run the installer:
  - Choose **Complete**.
  - Tick **Install MongoD as a Service**, and leave "Run service as Network Service user" selected. Without this, you have to create `C:\data\db` and start `mongod` by hand every time.
  - Leave **Install MongoDB Compass** ticked.
- [ ] Check that the service is running. In PowerShell, run:
  ```powershell
  Get-Service MongoDB
  ```
  It should say **Running**. If it doesn't, open `services.msc`, find **MongoDB Server**, and click Start.
- [ ] In **Compass**, click **New connection**, enter `mongodb://localhost:27017`, and click **Connect**.
- [ ] Click **+** next to Databases. Enter `sukipass` as the database name and `businesses` as the first collection. Compass won't create a database without a collection.
- [ ] In `api/.env`, set:
  ```
  MONGODB_URI=mongodb://127.0.0.1:27017/sukipass
  ```
  Use `127.0.0.1`, not `localhost`. Node tries the IPv6 address `::1` first, and you'd get `ECONNREFUSED ::1:27017`.

Don't change anything else in MongoDB's config. Only the API talks to it, from the same laptop, so it stays closed to the network.

## 2. Network (every time you join a hotspot)

- [ ] Connect the **laptop and the phone to the same hotspot**.
- [ ] On the laptop, go to **Settings → Network & internet → Wi-Fi → (the hotspot) → Network profile type** and choose **Private**. Hotspots often default to Public, and Public blocks incoming connections.
- [ ] Find the laptop's IP. Run `ipconfig` and read the **IPv4 Address** under the Wi-Fi adapter, for example `192.168.43.120`, or `172.20.10.x` on an iPhone hotspot. **It can change each time you join a network, so check it again on demo day.**
- [ ] Allow Node through the firewall. The first time Node starts, Windows asks: tick **Private networks** and click **Allow**. If you missed that prompt, run this in an **admin** PowerShell:
  ```powershell
  New-NetFirewallRule -DisplayName "SukiPass dev" -Direction Inbound -Protocol TCP -LocalPort 3000,4000 -Action Allow -Profile Private
  ```

## 3. App config

- [ ] **API (`api/`):** open CORS with `app.use(cors())`, then `app.listen(4000)`. With no host given, it listens on every network interface, which the phone needs.
- [ ] **Web env (`web/.env.local`):** point both values at the laptop's IP:
  ```
  NEXT_PUBLIC_API_URL=http://<laptop-ip>:4000
  NEXT_PUBLIC_WEB_URL=http://<laptop-ip>:3000
  ```
  Never use `localhost` here: on the phone, `localhost` means the phone. Restart or rebuild the web app after changing this, because `NEXT_PUBLIC_*` values are baked in at build time.

  The Join QR is built from `NEXT_PUBLIC_WEB_URL`, never from `window.location`. The laptop shows the Join QR from `http://localhost:3000`, because Counter mode needs `localhost` for the camera. A QR built from `window.location` would send the phone to `localhost`.
- [ ] **Login token:** send the JWT in the `Authorization` header, not a cookie. Cookies get unreliable when you mix `localhost` and the IP.
- [ ] **In dev:** run `next dev -H 0.0.0.0`, and add the laptop IP to `next.config.ts`:
  ```ts
  const nextConfig = { allowedDevOrigins: ['<laptop-ip>'] };
  ```
  Otherwise recent Next.js versions may block the phone from loading the dev server's files.

## Image uploads (local disk)

Uploaded images are saved on the laptop's disk. There is no cloud storage.

- **Folder:** `api/uploads/<kind>/`, with one subfolder per kind of image, for example `api/uploads/logos/`. Create the folders when the API starts, using `fs.mkdirSync(dir, { recursive: true })`.
- **Receiving uploads:** use `multer` with disk storage. Name each file with a random id plus its extension. Accept images only, and cap the size at about 2 MB.
- **Serving them:** add this to the API:
  ```ts
  app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')))
  ```
- **What Mongo stores:** only the relative path, for example `/uploads/logos/abc123.png`. The web app adds `NEXT_PUBLIC_API_URL` in front when it shows the image. Never store the full `http://<ip>...` URL, because the laptop IP changes between networks.
- **Git:** add `api/uploads/*` to `.gitignore`, and keep an `api/uploads/.gitkeep` so the folder exists in the repo.
- **Seed images:** commit the seeded demo shops' logos somewhere else, for example `api/seed/images/`, and have the seed script copy them into `api/uploads/logos/`. That way a fresh clone still has them.

## 4. On stage

- [ ] Start MongoDB. Usually it's already running as a service: check with `Get-Service MongoDB`.
- [ ] Start the API (`api/`).
- [ ] Build and start the web app (`web/`). Production mode is faster than dev mode and avoids the `allowedDevOrigins` check:
  ```
  next build && next start -H 0.0.0.0
  ```
- [ ] Seed the demo data.
- [ ] **Smoke test:** open `http://<laptop-ip>:3000` on the phone. If it won't load, either the hotspot blocks devices from seeing each other or the firewall is still blocking it. Fix that before you go on.

## Camera rules

Browsers only allow camera access on HTTPS or `localhost`. A plain HTTP address on your network (`http://<laptop-ip>`) does not count. So:

| What | Where it happens | Works? |
| --- | --- | --- |
| **Counter mode** scanning a Card QR | the laptop's webcam at `http://localhost:3000`. Hold the phone's Card QR up to it. | Yes |
| **Joining** by scanning the Join QR | the phone's **native camera app**, which just opens the link | Yes |
| **Wallet** | a normal browser tab on the phone | Yes |
| "Install to home screen" on the phone | needs HTTPS | No, skip it |
| In-browser scanning on the phone | needs HTTPS | No |

If you ever need Counter mode to scan from an **Android** phone, open `chrome://flags/#unsafely-treat-insecure-origin-as-secure` in Chrome on that phone. Add `http://<laptop-ip>:3000`, then relaunch Chrome. iOS has no equivalent setting.
