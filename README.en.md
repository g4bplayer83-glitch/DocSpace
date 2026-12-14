# DocSpace

[Français](README.md) · [Install](docs/INSTALL.md) · [Roadmap](ROADMAP.md) · [Security](SECURITY.md)

DocSpace is a self-hosted web chat for small groups. Share files in a channel, message a friend, join a voice room or invite someone to a game of Pong. The public distribution includes a Node.js server, the web client and a ZIP update planner.

## DocSpace Community · Hosted UI preview (3.8.0)

Luna and Milo plan a tournament, chat privately and join the Gaming voice room. Milo opens Tetris Clash while the voice controls stay in view.

![Two fictional players using the hosted interface in a local demo with simulated microphones](docs/demo.gif)

The demo uses fictional accounts and simulated microphones. After `npm ci`, run `DOCSPACE_UI=380 npm start` on Linux or macOS to try the optional 3.8.0 interface on the stable 3.5.1 community server. In PowerShell, set `$env:DOCSPACE_UI = '380'` before `npm start`. Restart without the variable for the classic interface. Hosted-only services are excluded.

This repository starts from a project snapshot on 14 December 2026.

## Run it locally

Install Node.js 22 or later and npm. In a terminal, run the following commands.

```sh
git clone --depth 1 https://github.com/g4bplayer83-glitch/DocSpace.git
cd DocSpace
npm ci
node --env-file=.env.example server.js
```

Open [localhost:8080](http://localhost:8080) and create a test account. Open a private window to create another. Send a message between them. The default local setup needs no external API keys. For Docker, use the commands in the [installation guide](docs/INSTALL.md).

Keep account files, messages, credentials and uploads outside the public directory and Git. Treat shared links as accessible to anyone who has the link. Use HTTPS on a remote host.

## Working on DocSpace

Run `npm run lint`, `npm test` and `node scripts/check-public.cjs` before submitting changes. Use synthetic data for screenshots and tests. See [Contributing](CONTRIBUTING.md) and [third-party notices](docs/NOTICES.md). Original DocSpace code is available under the [MIT license](LICENSE).
