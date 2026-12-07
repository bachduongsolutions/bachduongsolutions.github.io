# Bach Duong Solutions × PineTreeStudio

Game-studio-themed Hugo website showcasing **Bach Duong Solutions** (software engineering & cloud solutions) and **PineTreeStudio** (game development studio), configured for automatic deployment on **GitHub Pages**.

## Local Development

```bash
hugo server -D
```

Then open `http://localhost:1313`.

## Adding Content

- **Add a new game (PineTreeStudio)**: Create a Markdown file in `content/games/<slug>.md` with frontmatter (`title`, `studio`, `genre`, `status`, `platforms`, `engine`, `release_year`, `cover`, `accent`, `summary`, `features`).
- **Add a new project (Bach Duong Solutions)**: Create a Markdown file in `content/projects/<slug>.md` with frontmatter (`title`, `studio`, `category`, `status`, `stack`, `year`, `cover`, `accent`, `summary`, `highlights`).
- **Update company profile & links**: Edit `hugo.toml` and `content/about/_index.md`.

## Deploy to GitHub Pages

1. Push this repository to GitHub (default branch `main`).
2. In your repository, go to **Settings → Pages → Build and deployment**.
3. Set **Source** to **GitHub Actions**.
4. Every push to `main` automatically runs `.github/workflows/hugo.yml` and publishes to GitHub Pages.
