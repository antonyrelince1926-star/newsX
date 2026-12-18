# Live AI and technology news

NewsX uses public publisher RSS feeds that need no API keys: TechCrunch, Ars
Technica, and BBC Technology. It also checks the no-key DataCube AI feed.
Only AI and technology stories are displayed. Stories are restricted to the
past seven days, deduplicated, and linked to the original publisher. The
browser refreshes the feed every five minutes while visible. Articles with
missing or invalid source URLs are discarded; publisher coverage and multi-feed
matches are attributed, not presented as a truth verdict. Card and ticker
headlines add a brief editorial label; the original publisher headline is
preserved when a story is opened.

Optional API providers can be enabled by copying `.env.example` to `.env.local`,
adding your own keys, and restarting the server:

| Environment variable | Provider |
| --- | --- |
| `GNEWS_API_KEY` | [GNews](https://docs.gnews.io/endpoints/search-endpoint) |
| `CURRENTS_API_KEY` | [Currents](https://currentsapi.services/en/docs/search) |
| `NEWSDATA_API_KEY` | [NewsData.io](https://newsdata.io/documentation/news-api) |
| `NEWSAPI_API_KEY` | [NewsAPI](https://newsapi.org/docs/endpoints/everything) |
| `MEDIASTACK_API_KEY` | [Mediastack](https://mediastack.com/documentation) |

These credentials must be issued by the respective providers; NewsX does not
ship shared or hard-coded API keys. Keep `.env.local` server-side and out of
version control. Providers without a configured key are skipped, while the
public RSS and DataCube feeds continue to supply stories.

Publisher thumbnails are used when available. If a source has no usable image
or the image fails to load, NewsX renders a distinct local editorial
illustration from the story label and category. This fallback needs no image
service, API key, or external image request, and is illustrative rather than a
photograph of the reported event.

Cross-coverage is a signal that multiple feeds and publisher domains report a
similar headline; it is not proof that the claim is true, nor does it detect
coordinated or syndicated reporting. Single-publisher stories remain visible
with their source clearly identified.

DataCube AI updates daily, not continuously. Publisher RSS and optional news
providers each have their own publication cadence and availability. The app
polls while open and does not run a background job or persist a shared article
database. Public RSS sources are used according to their terms; this prototype
links to articles and does not republish full article text.

Each story includes three distinct, source-grounded insights: what changed,
what may become newly possible, and what readers can learn or adapt. These are
generated from the article headline and feed description using development-type
specific rules; they are not independent fact-checks or claims that an outcome
is certain. When the feed contains no detail beyond its headline, NewsX says so
instead of repeating the headline or inventing a before-and-after account.

The GitHub links to self-hosted fact-checking frameworks are source-code
repositories, not API keys or hosted services. Optional API providers are
queried only when their own keys are configured. Single-source stories remain
visible; additional publisher coverage is not a truth rating or a substitute
for fact-checking.
