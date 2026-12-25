# Readwise Board

Your Readwise Reader library as a board, grouped by topic. Add a topic and it pulls in matching documents you already saved.

It is a static web app. The matching model runs on your device. Your token, documents and topics stay in your browser, and there is no server of ours.

**[Try the demo](https://readwise-boards.vercel.app/?demo)** with made-up articles and no token.

![The board with topic columns](docs/board.png)

## What it does

- **Topics:** name a topic and a model in your browser finds the documents that belong to it. Move a card out and the topic learns from it.
- **Seven views:** Board, List, Queue (what fits in the time you have), Triage (one at a time), Timeline, Sources and Map.
- **Map:** a graph that links documents to their topic and to similar documents.
- **Archive:** archive from the app and it is archived in Readwise too.
- **Appearance:** White, OLED, Sepia, Sage and Mist themes, and three card sizes.
- **Phone:** the controls move to a bar at the bottom of the screen.

![The map view](docs/map.png)

## Use it

Open [readwise-boards.vercel.app](https://readwise-boards.vercel.app) and paste your [Readwise access token](https://readwise.io/access_token).

Also good to know:

- The first use downloads the matching model (about 200 MB).
- Reading a large library takes a while the first time, especially without a GPU or on a phone.
- The Map draws up to 300 documents (150 on a phone). Use the filter to see others.

## Run it yourself

Needs Node 22.12 or later.

```sh
npm install
npm run dev      # http://localhost:5173
```

To self-host, run `npm run build` and serve the `dist` folder. Use HTTPS or `localhost`, so the browser can cache the model and use the GPU. One runtime file is about 26 MB, over the per-file limit of some static hosts.

## What leaves your browser

| To | What | When |
|---|---|---|
| Readwise | Your token; archive actions | Sync, archive |
| Google | The domain of each saved article, to fetch its icon. No full address, token or article text. | Showing cards |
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
