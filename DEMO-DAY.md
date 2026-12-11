# SukiPass demo day guide

Everything you need to run SukiPass on a laptop that has never seen it, test every feature, and pitch it. Work through it from top to bottom on the demo laptop. On a fresh laptop the first setup takes about 30–45 minutes, most of it downloads.

Everything runs on the laptop. Nothing is deployed.

| Piece | Where | Address |
| --- | --- | --- |
| Web app (Next.js) | laptop, port 3000 | `http://localhost:3000` on the laptop, `http://<laptop-ip>:3000` on the phone |
| API (Express) | laptop, port 4000 | `http://<laptop-ip>:4000` |
| MongoDB | laptop, port 27017 | only the API talks to it |

`<laptop-ip>` is the laptop's IPv4 address on the hotspot, for example `192.168.43.120` or `172.20.10.3`. Step 1.6 shows how to find it.

---

## Quick reference

**Logins**

| Who | Login | Password or code |
| --- | --- | --- |
| Gupit Kanto (barbershop) owner | `gupit@sukipass.demo` | `suki1234` |
| Tinta Ink Studio (tattoo) owner | `tinta@sukipass.demo` | `suki1234` |
| Tsaa Mo (milk tea) owner | `tsaa@sukipass.demo` | `suki1234` |
| Kapé Tayo (cafe) owner | not seeded: you sign it up live, for example as `kape@sukipass.demo` | `suki1234` |
| Bea Santos (Member, on the phone) | name `Bea Santos`, mobile `0917 555 0123` | Card code `123 456` |

**Commands** (run them in PowerShell, from the `SukiPass` folder)

| What | Command |
| --- | --- |
| Install dependencies | `npm install` |
| Wipe and reseed the demo data | `npm run seed` |
| Start the API | `npm run start -w api` |
| Build the web app (again after every `web/.env.local` change) | `npm run build -w web` |
| Start the web app | `npm run start -w web` |
| Dev mode, API and web with hot reload (laptop only, too slow for the phone) | `npm run dev` |
| API tests (needs MongoDB running) | `npm test` |
| Type check | `npm run typecheck` |
| Rebuild the slides, then their PDF | `npm run pitch`, then `npm run pitch:pdf` |

**Bea's seeded Wallet** (after every `npm run seed`)

| Card | Starts at |
| --- | --- |
| Gupit Kanto | Suki Cuts **9/10**, **35 pts** |
| Tinta Ink Studio | **180 pts**, with Free touch-up **READY** |
| Tsaa Mo | Sip Suki **5/8** |

---

## 1. One-time setup on a new laptop

### What to bring

- [ ] **The laptop** (Windows 10 or 11) with a **webcam** and an account that can install apps and run an admin PowerShell.
- [ ] **The phone**: an iPhone with Safari, or an Android phone with Chrome.
- [ ] **A phone hotspot** that both the laptop and the phone join. Venue Wi-Fi often blocks devices from seeing each other, so don't rely on it. If the phone that shows the Wallet also runs the hotspot, that works too.
- [ ] **Internet** for the installs, `npm install` and `npm run build -w web` (the build downloads the fonts). A hotspot with mobile data is enough.
- [ ] **For the slides:** an HDMI adapter if the laptop drives the projector, or `pitch\SukiPass-pitch.pdf` on a USB stick if the venue's computer runs the slides.

> On a Mac instead? See [If the laptop is a Mac](#if-the-laptop-is-a-mac) at the end.

### 1.1 Let PowerShell run npm

Open **PowerShell** (Start → type `PowerShell` → Enter) and run:

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

Answer `Y`. Without this, a fresh Windows answers every `npm` command with *"running scripts is disabled on this system"*.

### 1.2 Install Git, Node.js, MongoDB and Chrome

In the same PowerShell window:

```powershell
winget install --id Git.Git -e
winget install --id OpenJS.NodeJS.LTS -e
winget install --id MongoDB.Server -e
winget install --id Google.Chrome -e
```

Skip any app the laptop already has. Accept the installer prompts. The MongoDB installer sets MongoDB up as a Windows service that starts with the laptop.

**Close PowerShell and open a new window**, so it picks up the new commands. Then check:

```powershell
git --version
node -v          # v26.x (SukiPass was built and tested on Node 26 LTS)
npm -v
Get-Service MongoDB
```

`Get-Service MongoDB` must say **Running**. If it says Stopped, run `Start-Service MongoDB` in an **admin** PowerShell.

<details>
<summary>No <code>winget</code>? Install by hand instead</summary>

- Git: https://git-scm.com/download/win
- Node.js: https://nodejs.org, the **LTS** download
- MongoDB Community Server: https://www.mongodb.com/try/download/community, the Windows `.msi`. In the installer, choose **Complete** and tick **Install MongoD as a Service**. You can untick Compass.
- Chrome: https://www.google.com/chrome

</details>

### 1.3 Clone the repo and install

Clone it into the home folder, not into Desktop or Documents: OneDrive often syncs those, and syncing `node_modules` makes everything slow.

```powershell
cd $HOME
git clone https://github.com/AdrianeDriane/SukiPass.git
cd SukiPass
npm install
```

From here on, every command runs in this `SukiPass` folder.

### 1.4 Create the two env files

```powershell
Copy-Item api\.env.example api\.env
Copy-Item web\.env.example web\.env.local
```

- **`api\.env`** works as it is. You can set `JWT_SECRET` to any random text, but don't change it after Bea signs in on the phone: that signs her out.
- **`web\.env.local`** needs the laptop's IP. You fill it in at step 1.6.

### 1.5 Join the hotspot and make it a Private network

- [ ] Turn on the hotspot. Connect the **laptop** and the **phone** to it.
- [ ] On the laptop, open **Settings → Network & internet → Wi-Fi → (the hotspot) → Network profile type** and choose **Private**. Windows blocks incoming connections on Public networks, so the phone can't reach the laptop.

### 1.6 Find the laptop's IP and put it in `web\.env.local`

```powershell
ipconfig
```

Under **Wireless LAN adapter Wi-Fi**, read the **IPv4 Address**, for example `192.168.43.120`. Then open the file:

```powershell
notepad web\.env.local
```

Replace both `192.168.x.x` with the IP, keeping the ports, and save:

```
NEXT_PUBLIC_API_URL=http://192.168.43.120:4000
NEXT_PUBLIC_WEB_URL=http://192.168.43.120:3000
```

Never use `localhost` here: on the phone, `localhost` means the phone itself.

> **The IP can change** every time the laptop joins a network, or the hotspot restarts. Whenever it does, edit this file again, then **rebuild and restart the web app** (step 2.3). The address is built into the web app at build time.

### 1.7 Open the firewall for ports 3000 and 4000

In an **admin** PowerShell (right-click PowerShell → **Run as administrator**):

```powershell
New-NetFirewallRule -DisplayName "SukiPass demo" -Direction Inbound -Protocol TCP -LocalPort 3000,4000 -Action Allow -Profile Private
```

When Node starts for the first time, Windows may also ask whether to let it through. Tick **Private networks** and click **Allow**. Don't click Cancel: that adds a block rule, and block rules beat the rule above.

### 1.8 Seed the demo data

```powershell
npm run seed
```

You should see:

```
Seeded mongodb://127.0.0.1:27017/sukipass: Gupit Kanto, Tinta Ink Studio and Tsaa Mo (password suki1234), Bea Santos (code 123456), and 4 weeks of Gupit Kanto history up to now.
```

What the seed does:

- wipes all SukiPass data, including Kapé Tayo and its uploaded logo, so you can rehearse the onboarding again;
- creates the 3 seeded Businesses with their owner logins and logos;
- creates Bea Santos with her 3 Cards (see the Quick reference), plus 24 other Members;
- replays 4 weeks of Gupit Kanto Visits and Redeems for its dashboard. The dates count back from the moment you run it, so **run it again on demo morning**.

The ids are fixed, so on the same laptop and IP, Bea stays signed in on the phone across a reseed.

### 1.9 Optional: run the tests

```powershell
npm test
```

This checks that Node and MongoDB work together. The tests use their own database, `sukipass_test`, so they don't touch the demo data.

### 1.10 Put Kapé Tayo's logo on the Desktop

You upload it during the live onboarding:

```powershell
Copy-Item demo\kape-tayo-logo.svg ([Environment]::GetFolderPath('Desktop'))
```

### 1.11 Install the slide fonts

Do this only if this laptop will show the slides from the `.pptx`. Open the `pitch\fonts` folder, select the five `.ttf` files, right-click, then choose **Install** (on Windows 11: **Show more options → Install**). Without them, PowerPoint swaps in another font. The PDF doesn't need them. [pitch/README.md](pitch/README.md) lists every slide.

---

## 2. Every time: start SukiPass

### 2.1 Check MongoDB

```powershell
Get-Service MongoDB
```

It should say **Running**. It starts with the laptop, so it usually is.

### 2.2 Terminal 1: the API

```powershell
npm run start -w api
```

Wait for `SukiPass API on http://0.0.0.0:4000`. Leave this window open.

The API doesn't reload by itself. If you change API code, stop it with `Ctrl+C` and start it again.

### 2.3 Terminal 2: the web app

Open a second PowerShell window, `cd $HOME\SukiPass`, then:

```powershell
npm run build -w web
npm run start -w web
```

Wait for `Ready`. Leave this window open too.

- Run `npm run build -w web` again **every time you change `web\.env.local`**. When nothing has changed since the last build, `npm run start -w web` alone is enough.
- Start the API before you open any page. A page opened while the API is down shows *"Can't reach SukiPass"* and doesn't retry. Just reload it.
- The demo uses production mode (`build` + `start`) because `next dev` takes several seconds per page on the phone. Use `npm run dev` only for coding on the laptop.

### 2.4 Smoke test

- [ ] On the laptop, open `http://localhost:3000`. You see the landing page with three Cards, each with its logo.
- [ ] On the laptop, open `http://<laptop-ip>:4000/businesses/gupit-kanto`. You see JSON text.
- [ ] **On the phone**, open `http://<laptop-ip>:3000`. You see the same landing page.

If the phone can't load it, see [Troubleshooting](#5-troubleshooting).

### 2.5 Stop SukiPass

Press `Ctrl+C` in each terminal. If port 3000 or 4000 stays busy afterwards, see [Troubleshooting](#5-troubleshooting).

---

## 3. Happy path: test every feature

Run this once on the demo laptop, ideally the day before. It covers the whole app, not just the stage path. **It changes the data, so run `npm run seed` when you finish.**

**Before you start:**

- `npm run seed`, then start the API and the web app (section 2).
- **Laptop:** use Chrome at `http://localhost:3000`. Counter mode needs `localhost`, not the IP, for the webcam.
- **Phone:** use Safari at `http://<laptop-ip>:3000`. If you have no phone with you, use a narrow Chrome window on the laptop at `http://<laptop-ip>:3000` instead. It has its own storage, separate from `localhost`.
- **Owner tabs:** each Chrome tab keeps its own owner sign-in, so several Businesses can be signed in at once. Always open a new tab with `Ctrl+T` and type the address. **Don't duplicate a tab**: the copy inherits the first tab's sign-in.

### A. Landing page (laptop)

- [ ] `http://localhost:3000` shows the hero *"Every suki has a drawer of paper stamp cards. Put yours on their phone."* with a fanned stack of Cards.
- [ ] *"Up and running in 3 steps."* lists the 3 steps.
- [ ] **Pricing** in the top bar jumps to the 3 tiers: Libre ₱0, Negosyo ₱299 (Most popular) and Asenso ₱799.
- [ ] The closing band says *"Bawat balik, may stamp."*
- [ ] **Sign in** opens `/signin`. Every **Simulan na** opens `/signup`.

### B. Owner sign-up and onboarding (laptop, tab 1)

- [ ] Click **Simulan na**. Sign up with `kape@sukipass.demo` and the password `suki1234`.
  - A password shorter than 6 characters is refused.
  - An email that's already taken is refused with *"That email already has a Business. Sign in instead."*
- [ ] **Name and logo:** type `Kapé Tayo`, upload `kape-tayo-logo.svg` from the Desktop, then click **Continue**.
- [ ] **Color:** pick **Coffee**. The Card preview changes color as you pick. Click **Continue**.
- [ ] **Type:** pick **Cafe**.
- [ ] **Program:** the review shows the Items with prices and Points (Iced Latte 5, Americano 4, Ensaymada 2, Ube pandesal 2), the Stamp goals Balik-Balik and Latte Lover, and the Points Rewards Free ensaymada (20 pts) and ₱100 off (60 pts). Click **Finish**.
- [ ] You see *"Kapé Tayo is ready."* Click **Show your Join QR**.
- [ ] **Join QR:** a big QR in Kapé Tayo's brand, with `http://<laptop-ip>:3000/b/kape-tayo` written underneath. It shows the IP, not `localhost`.
- [ ] The nav at the top has **Counter mode**, **Join QR** and **Dashboard**.

**Sign-in goes back to unfinished onboarding:** in a new tab, sign up as `test@sukipass.demo`, then close the tab during onboarding. Open a new tab, sign in as `test@sukipass.demo`, and you land back in onboarding, not Counter mode.

### C. A new Member joins (phone)

- [ ] If the phone is already signed in as Bea, open a **private** Safari tab for Juan and type the address under the Join QR, so Juan gets his own Wallet.
- [ ] Point the phone's **camera app** at the Join QR and tap the link. Safari opens Kapé Tayo's **Business page**: a faded Card with **Add to Wallet**.
- [ ] Tap **Add to Wallet**. Sign up with a test name and mobile, for example `Juan Test`, `0918 123 4567`.
- [ ] You land in the **Wallet**. The Kapé Tayo Card deals in first, and a toast says *"Added to your Wallet ✓"*.
- [ ] Tap the Card to open the Business page again. It now shows the live Card, the **Rewards** tiles with progress, the **Menu** of Items with what each earns, and a sticky **Show Card QR** button.
- [ ] Tap **Show Card QR**. The Card flips into a full-screen QR, with a 6-digit code and *"Waiting for the counter…"*. **Write down the code.**

### D. Give at Kapé Tayo (laptop tab 1, plus the phone)

- [ ] Keep the Card QR open on the phone. On the laptop, open **Counter mode** and allow the camera when Chrome asks.
- [ ] Hold the phone's Card QR up to the webcam. Juan's name and Card appear.
  - **Typed code:** click **Next Member**, type the 6 digits and click **Find**. You get the same result.
  - Typing fewer than 6 digits shows *"Type the 6 digits under the Member's Card QR"*.
- [ ] **Give:** **Confirm** stays disabled until you tap an Item. Tap **Iced Latte** twice and **Ensaymada** once. The total reads **"+1 Balik-Balik · +2 Latte Lover · +12 pts"**. Tap × on an Item to take one off.
- [ ] Click **Confirm**. A toast on the laptop reads *"Given: …"*.
- [ ] **Phone**, within about a second: the Card QR closes by itself, *"Salamat, suki!"* shows the pills, the Stamps thump onto the Card one by one, and the Points count up to 12.

### E. Bea's Wallet (phone)

- [ ] Switch to Bea. There's no Member sign-out, so use sign-up as sign-in in a separate tab: if Juan is in a private tab, go back to a normal Safari tab; otherwise open a private one. Open `http://<laptop-ip>:3000/wallet` and enter `Bea Santos`, `0917 555 0123`.
  - Numbers with spaces or `+63` work: `+63 917 555 0123` signs in the same Member.
  - Entering an existing mobile with a different name signs that Member in and keeps their stored name.
- [ ] Bea's Wallet has 3 Cards in their own colors: **Gupit Kanto 9/10 and 35 pts**, **Tinta 180 pts with a READY stamp**, and **Tsaa Mo 5/8**.
- [ ] The page dots under the rail show a mango dot for Tinta. The **Ready to claim** list has a Tinta row, and tapping it opens Tinta's Business page.
- [ ] On Gupit Kanto's Business page, the *"Isang stamp na lang!"* callout shows, because Suki Cuts is one Stamp away.

### F. The 10th Stamp and a Redeem at Gupit Kanto (laptop tab 2, plus the phone)

- [ ] `Ctrl+T`, open `http://localhost:3000/signin` and sign in as `gupit@sukipass.demo` / `suki1234`. You land in Counter mode.
- [ ] Phone, as Bea: open Gupit Kanto's Business page and tap **Show Card QR**.
- [ ] Scan it, or type `123456`. The laptop shows Bea at Suki Cuts 9/10 and 35 pts.
- [ ] Tap **Haircut** → **Confirm**.
- [ ] **Phone:** the 10th Stamp lands, then the **"Libreng gupit! Reward ready"** takeover fills the screen in Gupit Kanto red, with confetti and a tilted READY stamp. It stays up.
- [ ] **Laptop, Redeem panel:** it lists the Rewards Bea can afford right now: **Libreng gupit** (the Stamp Reward) and **₱50 off**. Pick both, then **Confirm**. The toast reads *"Redeemed: Libreng gupit, ₱50 off"*.
- [ ] **Phone:** REDEEMED slams over the takeover and wipes it away, the Suki Cuts row empties to **0/10**, and Points roll **50 → 0**.

### G. Dashboard (laptop tab 2)

- [ ] Click **Dashboard**. You see 4 tiles (Members, then Visits, Stamps and Points given, and Rewards redeemed, each for the last 7 days), a bar chart of Visits per day for 28 days, and a feed of the 10 newest activities.
- [ ] Bea's Haircut Visit and her Redeem sit at the top of the feed.
- [ ] Kapé Tayo's dashboard (tab 1) is nearly empty: only Juan's Visit. That's expected.

### H. Rules and the other seeded Businesses

- [ ] **No Card here:** `Ctrl+T`, sign in as `tinta@sukipass.demo`, then type Juan's code in Counter mode. It shows *"No Tinta Ink Studio Card yet. Ask them to scan the Join QR."* Counter mode never creates a Card.
- [ ] **Points-only Redeem:** in Tinta's Counter mode, type `123456`. Redeem **Free touch-up** → Confirm. Bea goes 180 → 80 pts, and Tinta's READY badge disappears from her Wallet.
- [ ] **Stamps from chosen Items:** `Ctrl+T`, sign in as `tsaa@sukipass.demo`, type `123456`, then tap **Taro milk tea** three times → **Confirm**. Sip Suki goes 5 → 8/8, and the phone shows the **"Free large! Reward ready"** takeover.
- [ ] **Double tap:** on a Business page, tapping **Add to Wallet** twice still gives one Card.
- [ ] **Sign out** (top right of the owner screens) goes back to sign-in.

### I. Reset

```powershell
npm run seed
```

This brings Bea back to her starting Cards and deletes Kapé Tayo, Juan and the test owner. **Reload every laptop tab afterwards.** The Gupit Kanto, Tinta and Tsaa Mo tabs stay signed in, because their ids are fixed. Kapé Tayo's tab needs a new sign-up.

---

## 4. Pitch script: the slides and the live demo

**The setup:** a projector or TV shows the slides in [pitch/](pitch/). For the demo, the judges gather round the laptop and the phone, close up. You play both the café owner (laptop) and Bea, the regular (phone). The whole pitch takes about 4:50:

| Part | Time | Where |
| --- | --- | --- |
| Opening slides 1–4 | 0:00–0:40 | projector |
| Live demo, beats 1–6 | 0:40–4:20 | laptop and phone. Slide 5, *Live demo*, stays on the projector. |
| Closing slides 6–7 | 4:20–4:50 | projector |

The slides cover the problem and the pricing, so the demo doesn't repeat them. The goal of the demo is for the judges to see three things up close:

1. a shop sets up its own digital Card in about a minute;
2. a regular joins with the phone's own camera, with no app;
3. Stamps and Rewards land on the phone the moment the counter gives them.

Slides 8–13 are a backup section. The pitch stops at slide 7, so nobody sees them unless the demo fails (see 4.3).

### 4.1 Thirty minutes before

- [ ] Hotspot on, with the laptop and the phone on it. Run `ipconfig`. **If the IP has changed**, update `web\.env.local`, then `npm run build -w web` and restart the web app.
- [ ] `npm run seed`. This makes the dashboard fresh for today and removes Kapé Tayo from the rehearsal.
- [ ] Start the API and the web app (section 2). Do the smoke test (2.4), including the phone.
- [ ] **Phone (Safari):**
  - [ ] Open `http://<laptop-ip>:3000/wallet` and sign in as `Bea Santos` / `0917 555 0123`. Check her 3 Cards: Gupit Kanto 9/10, Tinta READY and Tsaa Mo 5/8.
  - [ ] Settings → Display & Brightness → **Auto-Lock → Never**. Brightness up, silent mode on, notifications off (Focus).
  - [ ] Close Safari's other tabs. Stay in Safari: don't add SukiPass to the home screen, because that copy has its own storage and Bea wouldn't be signed in there.
- [ ] **Laptop (Chrome):**
  - [ ] **Tab 1:** `http://localhost:3000`, the landing page, scrolled to the top.
  - [ ] **Tab 2** (`Ctrl+T`): `http://localhost:3000/signin` → `gupit@sukipass.demo` / `suki1234` → Counter mode. Allow the camera. Rehearse one scan: hold up Bea's Card QR, check that her Card appears, then click **Next Member**. A scan alone changes nothing.
  - [ ] Zoom in (`Ctrl` + `+`) to about 125% so the judges can read it at arm's length. Close every other app and tab.
  - [ ] `kape-tayo-logo.svg` is on the Desktop (step 1.10).
- [ ] **Slides**, one of these two:
  - [ ] **The venue's computer runs them:** give the organizers `pitch\SukiPass-pitch.pdf`, which has the fonts built in. It has no speaker notes, but every line is in 4.2.
  - [ ] **The laptop drives the projector:** the fonts are installed (step 1.11). Press `Win`+`P` → **Extend**. Open `pitch\SukiPass-pitch.pptx`. In **Slide Show → Set Up Slide Show**, set the slide show monitor to the projector and untick **Use Presenter View**. Start from slide 1, and keep Chrome on the laptop's own screen. During the demo the projector keeps slide 5. To go on afterwards, `Alt`+`Tab` to **PowerPoint Slide Show** and press `→`.
- [ ] Charge both devices. Phone on a charger if you can.

### 4.2 The beats

| # | Time | Projector | Laptop | Phone |
| --- | --- | --- | --- | --- |
| — | 0:00–0:40 | Slides 1–4 | — | — |
| 1 | 0:40–0:50 | Slide 5 | Landing page → **Simulan na** | — |
| 2 | 0:50–1:50 | Slide 5 | Onboard Kapé Tayo → **Join QR** | — |
| 3 | 1:50–2:20 | Slide 5 | Join QR on screen | Camera → Business page → **Add to Wallet** |
| 4 | 2:20–3:10 | Slide 5 | Kapé Tayo Counter mode: scan, then Give | Card QR → Stamps thump in, Points roll up |
| 5 | 3:10–4:00 | Slide 5 | Gupit Kanto Counter mode (tab 2): Give Haircut, then Redeem | **Reward ready!**, then REDEEMED |
| 6 | 4:00–4:20 | Slide 5 | Gupit Kanto dashboard | — |
| — | 4:20–4:50 | Slides 6–7 | — | — |

Each slide's speaker notes hold the same lines as below.

#### Opening slides (0:00–0:40), projector

**Slide 1, title (5 s):**
> "Hi! This is SukiPass: digital stamp cards for Philippine shops."

**Slide 2, the problem (12 s):**
> "Every suki in the Philippines has a drawer full of paper stamp cards. They get lost, they get wet, and nobody remembers which shop they're one stamp away at. And the shop learns nothing about who keeps coming back."

**Slide 3, the market (13 s):**
> "And this isn't a niche. The Philippines has 1.24 million MSMEs: 99.63% of all businesses, and nine in ten are micro shops. About 190,000 of them serve food or lodging, and cafés and milk tea shops are where we start. Their regulars are ready: in 2025, 72% of payments to shops were already digital."

**Slide 4, what SukiPass is (10 s):**
> "SukiPass puts each shop's own card on its regulars' phones, with no app to download. One Wallet, and every shop keeps its own brand. The shop sets up its Card, puts up a Join QR, and gives Stamps at the counter."

**Do:** press `→` to slide 5, *Live demo*, and walk to the laptop. Slide 5 stays up for the whole demo.

#### Beat 1: into the demo (0:40–0:50), laptop tab 1

**Show:** the landing page hero, with the fanned Cards.

**Say:**
> "Let me show you. I just opened a café, Kapé Tayo."

**Do:** click **Simulan na**.

#### Beat 2: a shop sets up in a minute (0:50–1:50), laptop tab 1

**Do:**

1. Sign up: `kape@sukipass.demo` / `suki1234`.
2. Type the name `Kapé Tayo` (`Kape Tayo` is fine too, the address is the same). Upload the logo from the Desktop → **Continue**.
3. Pick **Coffee** → **Continue**.
4. Pick **Cafe**.
5. Program review: point at it, don't change anything → **Finish**.
6. **Show your Join QR**.

**Say** while you click:
> "My logo, my color: this is exactly what my customers will see. I pick what kind of shop I am, and I get a ready-made loyalty program. Balik-Balik gives a stamp every visit, Latte Lover gives a stamp for every iced latte, and there are points on everything. I can tweak it, but it already works. That's it. Kapé Tayo is live, and here's my Join QR for the counter."

#### Beat 3: a regular joins with no app (1:50–2:20), phone

**Do:** open the phone's **camera app** and point it at the Join QR on the laptop. Tap the link. On Kapé Tayo's Business page, tap **Add to Wallet**. The Card deals into Bea's Wallet.

**Say:**
> "Bea is one of my regulars. She just points her phone camera, with no app store and no download. She already uses SukiPass at her barber and her milk tea place, so Kapé Tayo's card drops right into the same Wallet. One Wallet, and every shop keeps its own brand."

Hold the phone up so the judges see the Card slide in and *"Added to your Wallet ✓"*.

#### Beat 4: Stamps land live (2:20–3:10), laptop tab 1 + phone

**Do:**

1. Laptop: click **Counter mode** in the nav.
2. Phone: tap the Kapé Tayo Card → **Show Card QR**.
3. Hold the phone's QR up to the webcam. Bea's Card appears on the laptop.
4. Tap **Iced Latte** twice and **Ensaymada** once. The total reads *"+1 Balik-Balik · +2 Latte Lover · +12 pts"*.
5. Hold the phone where the judges can see it, then click **Confirm**.

**Say:**
> "At the counter, my staff scan Bea's card with any laptop webcam. Two iced lattes and an ensaymada. Watch her phone."

Click Confirm, and let the animation speak. Then:

> "The stamps land the moment I confirm. Nobody taps anything on her phone."

#### Beat 5: the wow, a Reward unlocks (3:10–4:00), laptop tab 2 + phone

**Do:**

1. Laptop: switch to **tab 2**, Gupit Kanto's Counter mode, already signed in.
2. Phone: swipe to the **Gupit Kanto** Card → open it → **Show Card QR**.

**Say:**
> "Bea's also a regular at Gupit Kanto, the barbershop down the street. Nine out of ten stamps. One more haircut…"

3. Scan, then **Haircut** → **Confirm**.
4. Phone: the 10th Stamp lands, and **"Libreng gupit! Reward ready"** takes over the screen. Hold it up and pause for a moment.

**Say:**
> "Libreng gupit! Her tenth stamp just unlocked a free haircut. She can claim it right now."

5. Laptop: in **Redeem**, pick **Libreng gupit** and **₱50 off** → **Confirm**.
6. Phone: REDEEMED slams in, the row resets to 0/10, and Points roll down to 0.

**Say:**
> "Redeemed. The card resets, and she's already working toward the next one."

#### Beat 6: the owner's view (4:00–4:20), laptop tab 2

**Do:** in tab 2, click **Dashboard**.

**Say:**
> "And the owner finally sees who comes back: Members, Visits this week and Rewards redeemed. Bea's haircut from ten seconds ago is right at the top."

**Do:** go back to the projector and press `→` to slide 6. If the laptop drives the projector, `Alt`+`Tab` to **PowerPoint Slide Show** first.

#### Closing slides (4:20–4:50), projector

**Slide 6, pricing (15 s):**
> "It's free for a shop's first 50 suki, and ₱299 a month, about ₱10 a day, for up to 500. Every tier gets the whole product."

**Slide 7, close (15 s):**
> "Bawat balik, may stamp. Every visit counts. Next up are multiple branches and Staff accounts. That's SukiPass. Thank you!"

Stop at slide 7. The slides after it are the backup section.

### 4.3 If something breaks on stage

| Problem | What to do |
| --- | --- |
| The webcam won't read the Card QR | Type the 6-digit code shown under the QR into **Member code** → **Find**. Bea's is `123456`. |
| The phone's camera won't open the Join QR | In Safari, type the address shown under the Join QR, such as `http://<laptop-ip>:3000/b/kape-tayo`. |
| Bea got signed out on the phone | Go to `/wallet` and enter `Bea Santos` / `0917 555 0123`. Sign-up doubles as sign-in, so her Wallet comes back. |
| The phone can't reach the laptop at all | Open a narrow Chrome window on the laptop at `http://<laptop-ip>:3000/wallet`, sign in as Bea, and use it as the phone. In Counter mode, type `123456` instead of scanning. |
| A page says *"Can't reach SukiPass"* | Check that terminal 1 (the API) is still running, then reload the page. |
| You need to restart the run | `npm run seed`, reload the tabs, and sign up Kapé Tayo again. |
| The demo can't go on at all (no network, the laptop froze) | On the slides, type `9` and press `Enter`. Slides 9–13 show beats 2–6 in screenshots: narrate them with the same lines. Then type `6` and press `Enter` for pricing. |

### 4.4 Questions judges may ask

- **"Do customers need to install anything?"** No. It's a mobile web app: the phone's camera opens the Join QR, and the Wallet lives in the browser.
- **"How does the phone update so fast?"** The Wallet checks for new activity every second while it's open, so a Give or Redeem shows up within about a second.
- **"What if a customer changes phones?"** They enter the same mobile number, and their Wallet comes back.
- **"Can the shop change its program?"** It picks a preset and edits it during setup. After that, the Program is fixed, so Members' Cards never change rules under them.
- **"Where do the market numbers come from?"** From two government sources. DTI's 2024 Philippine MSME Statistics, built on the PSA's 2024 List of Establishments, gives the 1.24M MSMEs (99.63%) and the 15.41% in food and lodging. The BSP's 2025 Report on E-payments Measurement, page 4, gives the 72% of merchant payments that were digital in 2025. The 190K+ is our own arithmetic: 15.41% × 1,236,908. [pitch/SOURCES.md](pitch/SOURCES.md) has the links and the exact figures.
- **"What's built and what's mocked?"** Everything on stage really runs against the API and database. The pricing tiers are static, and Bea's starting Cards and Gupit Kanto's 4 weeks of history are seeded.

---

## 5. Troubleshooting

| Symptom | Fix |
| --- | --- |
| *"running scripts is disabled on this system"* | Step 1.1: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`. |
| `npm run seed` or the API fails with `ECONNREFUSED 127.0.0.1:27017` | MongoDB isn't running. `Get-Service MongoDB`, then `Start-Service MongoDB` in an admin PowerShell. |
| `npm run build -w web` says to set `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_WEB_URL` | `web\.env.local` is missing or empty. Do steps 1.4 and 1.6. |
| The build hangs or warns about fonts | The build needs internet to download the fonts. Turn on mobile data on the hotspot and build again. |
| The phone can't open `http://<laptop-ip>:3000` | Check, in order: (1) both devices are on the same hotspot; (2) the IP in `web\.env.local` matches `ipconfig`, and you rebuilt after changing it; (3) the network is **Private** (step 1.5); (4) the firewall rule exists (step 1.7). If someone clicked Cancel on Node's firewall prompt, open **Windows Security → Firewall & network protection → Allow an app through firewall**, and tick **Private** for **Node.js JavaScript Runtime**. |
| The laptop loads but logos or data are missing on the phone | The web app was built with an old IP. Fix `web\.env.local`, `npm run build -w web`, and restart the web app. |
| Counter mode says *"No camera found"*, or the camera stays black | Open Counter mode at `http://localhost:3000`, not the IP. Allow the camera in Chrome (the camera icon in the address bar). Check **Windows Settings → Privacy & security → Camera** allows desktop apps, and close other apps using the webcam (Zoom, Teams). |
| *"Port 3000 (or 4000) is already in use"* | An old run is still holding it. Find it and stop it: `Get-NetTCPConnection -LocalPort 3000,4000 -State Listen \| Select-Object LocalPort, OwningProcess`, then `Stop-Process -Id <OwningProcess>`. |
| Cards show missing fields or old data | Run `npm run seed` and reload. |
| An owner tab shows the wrong Business | You duplicated a tab. Close it, `Ctrl+T`, and sign in again. |

---

## 6. After the demo: tidy up the borrowed laptop

In an admin PowerShell:

```powershell
Remove-NetFirewallRule -DisplayName "SukiPass demo"
Stop-Service MongoDB
Set-Service MongoDB -StartupType Manual
```

To remove everything, uninstall **MongoDB**, **Node.js** and **Git** from **Settings → Apps** (only the ones you installed), and delete the `SukiPass` folder in the home folder.

---

## If the laptop is a Mac

The steps are the same, with these swaps:

| Step | On a Mac |
| --- | --- |
| 1.1 | Skip it. |
| 1.2 | Install Homebrew from https://brew.sh, then: `brew install git node` and `brew tap mongodb/brew && brew install mongodb-community && brew services start mongodb-community`. |
| 1.4 | `cp api/.env.example api/.env` and `cp web/.env.example web/.env.local`. |
| 1.5 | No network profile to change. |
| 1.6 | Find the IP with `ipconfig getifaddr en0`. Edit with `open -e web/.env.local`. |
| 1.7 | When macOS asks whether `node` may accept incoming connections, click **Allow**. |
| 1.10 | `cp demo/kape-tayo-logo.svg ~/Desktop/` |
| 2.1 | `brew services list` should show `mongodb-community` as `started`. |
| Ports | `lsof -i :3000` to find the process, then `kill <PID>`. |
| Camera | **System Settings → Privacy & Security → Camera** → allow Chrome. |
