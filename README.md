# Readwise Boards

A Kanban board of your Readwise Reader library, grouped into topics. Add a topic and it pulls in matching documents you already saved.

It is a static web app. Your token, documents and topics stay in your browser; there is no server of ours.

## Run

Needs Node 22.12 or later.

```sh
npm install
npm run dev      # http://localhost:5173
```

Add `?demo` to the address to try it with made-up articles and no token.

To self-host, run `npm run build` and serve the `dist` folder. Use HTTPS or `localhost`, so the browser can cache the model and use the GPU. Without a GPU the first read of a large library takes much longer. One runtime file is about 26 MB, over the per-file limit of some static hosts.

## What leaves your browser

| To | What | When |
|---|---|---|
| Readwise | Your token; archive actions | Sync, archive |
| Vercel | Page views: address, referrer, browser, device and country. No token or article text. | Every visit, when hosted on Vercel |
| Hugging Face | A download request for the matching model (EmbeddingGemma 2, about 200 MB). No article text. | First use |
| Anthropic | Titles and summaries, with your API key | Only if you add a key and press a Claude button |

Keys are kept in `localStorage`. Anyone who can run scripts on the page's origin can read them, so host it on an origin of its own.

## Develop

```sh
npm test
npm run lint
npm run build
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE). The EmbeddingGemma 2 model is downloaded from Hugging Face under its own license (Apache 2.0). This project is not affiliated with Readwise or Anthropic.
