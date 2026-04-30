# Nachytej AI Assistant (Browser Extension)

Proof-of-concept browser extension that injects a small chat UI into matching pages, sends the user prompt plus page button labels to an AI endpoint, and highlights bold phrases from the AI response on the page.

## Features

- Injected chat box (bottom-left) with user/AI messages
- Uses only clickable labels from the current page as AI context
- Highlights **bold** phrases from the AI response on the page
- Collapsible chat panel
- Vite build with .env API key injection

## Tech Stack

- Manifest V2 extension (Firefox compatible)
- Content script UI (HTML/CSS/JS)
- Background script for AI requests
- Vite bundling

## Setup

1) Install dependencies

```
npm install
```

2) Add your API key

Create or edit .env:

```
VITE_API_KEY=your_api_key_here
```

3) Build

```
npm run build
```

4) Load the extension

- Firefox: open about:debugging -> This Firefox -> Load Temporary Add-on
- Select dist/manifest.json

## Usage

- Open a matching page (see manifest.json content_scripts matches)
- Use the chat panel to ask for navigation help
- The AI should bold exact clickable labels (the extension highlights them)

## How It Works

- content.js injects content.html + content.css
- content.js collects clickable labels (buttons/links/etc.)
- background.js calls the AI endpoint
- AI response is shown in the chat and bold phrases are highlighted

## Improve This Project

- Add a persistent settings UI for API key and model
- Improve element matching (use ARIA labels, titles, or data attributes)
- Add a click-to-activate flow for highlighted elements
- Add caching for labels on SPA route changes
- Add i18n for UI text
- Add a better rate limit / error display
- Use better model
- Use edupage help page as context

## Notes

- This is a proof of concept. Secrets are injected at build time.
- Do not commit real API keys.
