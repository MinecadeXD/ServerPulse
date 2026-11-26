<div align="center">

<img width="1280" height="640" alt="ServerPulse Banner" src="https://github.com/user-attachments/assets/20cc3ad7-eec8-48ff-98a2-0d6b484c2750" />

# 📡 ServerPulse

**Self-hosted latency and bandwidth testing for your server**

[![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES2022-F7DF1E?logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

*A lightweight network tester that measures the connection from a visitor's browser to the server hosting ServerPulse.*

</div>

---

## Features

- 📶 **Latency testing** — 40 requests with median, average, minimum, maximum, jitter, and packet-loss measurements.
- 🚀 **Bandwidth testing** — 2 MB download and upload tests.
- 📍 **Server location** — displays the approximate hosting-server location using an IP geolocation lookup.
- 🔒 **No result storage** — test measurements stay in the current browser session; they are not submitted to a database or shared leaderboard.
- 📱 **Responsive UI** — usable on desktop and mobile browsers.
- 🌙 **Dark-first design** — clean interface for comfortable use.

## Quick Start

### 1. Clone the repository

```bash
git clone https://github.com/MinecadeXD/ServerPulse.git
cd ServerPulse
```

### 2. Install dependencies

Requires **Node.js 22 or newer**.

```bash
npm install
```

### 3. Configure the port

Copy the sample environment file:

```bash
cp .env.example .env
```

Set the port required by your host in `.env`:

```env
PORT=3000
```

Your hosting provider may supply `PORT` automatically. ServerPulse requires a valid port and does not silently select a fallback.

### 4. Start ServerPulse

```bash
npm start
```

Open the address supplied by your hosting provider. For local development, use `http://localhost:3000` if your configured port is 3000.

## Configuration

ServerPulse has one required setting:

| Variable | Purpose |
|---|---|
| `PORT` | HTTP port to listen on; must be an integer from 1 to 65535 |

Keep your real `.env` file private. It is excluded from Git.

## How It Works

ServerPulse runs on a host you control. Each visitor tests the connection from their own browser to that host.

### Latency

The latency test performs 40 requests to the ServerPulse endpoint. It displays each response time and calculates median, average, minimum, maximum, jitter, and packet loss. The first successful request is treated as a warm-up sample for summary calculations.

### Bandwidth

The download and upload tests each transfer a 2 MB payload and display the measured speed in Mbps. The tests do not save or submit their measurements.

### Server location

At startup, ServerPulse requests approximate hosting-server geolocation from [ipwho.is](https://ipwho.is/). The location is cached in memory and shown on the page. If the lookup fails, the page displays “Location unavailable.”

## Repository Structure

```text
ServerPulse/
├── public/
│   ├── index.html
│   ├── style.css
│   └── app.js
├── server.js
├── package.json
├── .env.example
├── .gitignore
└── LICENSE
```

## Deployment Requirements

ServerPulse can run on Node.js hosting that supports:

- Node.js 22 or newer
- `npm install`
- `npm start`
- An available HTTP port provided through `PORT`
- Outbound HTTPS access for the optional server-location lookup

No database, persistent data directory, or database native addon is required.

## Privacy and Limitations

- ServerPulse does not ask visitors for a username, account, password, or email.
- It does not save measurements or maintain a shared leaderboard.
- It does not intentionally store visitor IP addresses.
- The geolocation provider receives the hosting server's outbound lookup request; location is approximate.
- Measurements reflect the visitor's device, browser, network, ISP, and server load.
- ServerPulse measures the connection to its own host. It is not a general-purpose tester for arbitrary endpoints or a continuous uptime monitor.

## License

MIT — see [LICENSE](LICENSE).

<div align="center">

### Made with ♥️ by [Minecade](https://github.com/MinecadeXD)

</div>
