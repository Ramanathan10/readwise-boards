# Contributing

Bug reports and pull requests are welcome. For a large change, open an issue first.

## Setup

Needs Node 22.12 or later.

```sh
npm ci
npm run dev
```

Open `http://localhost:5173/?demo` to work with made-up articles and no token.

## Before you open a pull request

```sh
npm run lint
npm test
npm run build
```

- Add a test when you change matching, sorting or sync.
- Keep the app static: no server of ours, and nothing new leaves the browser without saying so in the README table.
- Never put a token, API key or your own library data in code, tests, screenshots or issues.

[docs/architecture.md](docs/architecture.md) describes the design.

Contributions are licensed under the [MIT License](LICENSE).
