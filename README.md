# Badge Everything

**Show your place on a leaderboard with one small SVG.** Generate a badge in your browser or let GitHub Actions refresh it daily. Your README serves the saved image directly from GitHub.

[![LeetCode rank](badges/leetcode-global.svg)](https://leetcode.com/u/AleAle12/)
[![LeetCode solved](badges/leetcode-solved.svg)](https://leetcode.com/u/AleAle12/)
[![GitHub follower rank](badges/github-global.svg)](https://github.com/Berserk-hub150)

[Download the project](https://github.com/Berserk-hub150/Badge-Everything/archive/refs/heads/main.zip) · [Download leaderboard studio](https://github.com/Berserk-hub150/Badge-Everything/raw/refs/heads/main/index.html) · [Download platform studio](https://github.com/Berserk-hub150/Badge-Everything/raw/refs/heads/main/studio.html)

## Universal leaderboard studio

Open **[index.html](index.html)** from the downloaded project. Click **Try Express contributors** to fetch a real public dataset and rank the selected user by contributions in the returned rows.

1. Choose a public HTTPS URL or paste/upload an export. Supported formats are static HTML tables, CSV, semicolon-separated data, TSV and JSON arrays of records. Paste a spreadsheet selection with column headers directly into snapshot mode.
2. Select the table number (starting at 1) or enter the path to a nested JSON array, such as `data.standings`. Select **Read leaderboard**.
3. Choose a unique name or ID column and enter your exact handle. Matching ignores case and surrounding spaces. Duplicate matches stop the export.
4. Choose **Use published place** if the site provides ranks. Otherwise choose the score column and its direction. Tied scores share the same position. Calculated ranks show the number of rows compared.
5. Set the title, color and filename. Generate and download your SVG, then copy Markdown. Store the SVG under `badges/` beside your root README.

**Try a local example.** Upload [standings.csv](examples/standings.csv), use Orion as the username, select Place and supply a public results link. The example is fictional. Snapshot badges carry a snapshot label and do not refresh.

**Try a live example.** Run `npm ci` and `node run.mjs examples/express.json`. This [example configuration](examples/express.json) reads the first 30 records from GitHub. Run `npm run export` to restore the default snippets. For scheduled runs put your own live entries in badges.json.

### Limits and privacy

- Only the supplied page or dataset is ranked. No automatic pagination. Prefer the published rank for multi-page sites.
- Up to 5 MB and 50,000 rows. Use plain numeric scores, one header row and simple HTML tables without merged cells. JSON object properties use dotted paths. A CSV export works for complex layouts.
- Browser access depends on CORS. For blocked requests use a downloaded file or test a trusted public data feed with Node. For JavaScript-only pages and login-only rankings, copy the visible table or obtain an authorized export. Never commit tokens, private URLs or private standings.
- The exporter reads URLs from your trusted local config or default branch. Review changes before running. Do not expose it as a server accepting arbitrary URLs. The GitHub token is only used for built-in GitHub metrics.
- A linked source is for inspection. The badge is not an independent certification.

## Built-in platforms

1. Download [studio.html](studio.html) using the raw download button. Open the saved file in your browser.
2. Select a metric, enter your handle and choose a color. For a custom competition, choose **Any leaderboard**, enter a place and link the public results.
3. Click **Generate badge**. Save the SVG in the **badges** folder next to your root README and paste the copied Markdown into that README.
4. Commit both files. To use the image from another repository, replace the relative path with the raw GitHub URL for the committed SVG.

Live lookups require internet access. If a browser blocks a provider, copy the configuration from the editor and use Node.js instead.

## Metrics

| Provider | Modes | Input |
| --- | --- | --- |
| GitHub | github-rank, github-location | Personal login, plus location for regional searches |
| GitHub | github-stars, github-forks | Owner and repository name |
| LeetCode | leetcode-rank, leetcode-solved | LeetCode username |
| LeetCode contests | leetcode-top, leetcode-contest, leetcode-rating | Rated contestant |
| Codeforces | codeforces | Rated handle |
| Stack Overflow | stackoverflow | Numeric user ID |
| Other leaderboards | manual | Label, positive rank and HTTPS results URL |

GitHub follower rank is one plus the number of indexed users with strictly more followers. Ties share a place. A location badge uses GitHub location search and requires the account to appear in the matching search. Search results can lag and locations are self-reported. These estimates can differ from third-party country rankings.

LeetCode profile rank and contest standings are separate. Public data comes through [alfa-leetcode-api](https://github.com/alfaarghya/alfa-leetcode-api). Other lookups use GitHub, Codeforces and Stack Exchange APIs. Requests disclose the selected identifiers to their providers. Manual badges are labeled and link to user-supplied evidence. They are not independently verified.

## Refresh automatically

Edit [badges.json](badges.json) to replace the example accounts. Each entry needs a unique lowercase file ID. Paste entries from the studio inside the JSON array, separated by commas.

```json
[
  {"id":"global","mode":"leetcode-rank","user":"AleAle12","color":"#ffba52"},
  {"id":"regional","mode":"github-location","user":"Berserk-hub150","location":"Italy"}
]
```

Push the files including [.github/workflows/update.yml](.github/workflows/update.yml) to the default branch. Allow Actions to write contents, then choose **Actions → Refresh badges → Run workflow**. The workflow also requests daily runs at 05:34 UTC. It commits only after every configured lookup succeeds. No external API key is required. Remove unavailable metrics if they block updates.

Copy links from [snippets.md](snippets.md) into your root README. Keep the filenames stable. Remove outdated SVGs manually when removing entries. The workflow updates files in its own repository only.

## Develop locally

Node.js 22+ and npm. The prebuilt browser files work without installation.

```sh
npm ci
node --test
node run.mjs
node build.mjs
```

The exporter writes SVGs and Markdown. The build produces index.html from app.mjs and universal.template, plus studio.html from engine.mjs and studio.template. To add a provider, extend modes and generate in engine.mjs, add a fixture to engine.test.mjs and rebuild.
