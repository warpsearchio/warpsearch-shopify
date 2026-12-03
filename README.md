# WarpSearch for Shopify

Fast, as-you-type **product search for Shopify stores**, with filters, facets and sorting,
powered by [WarpSearch](https://warpsearch.io/), the fast, affordable serverless search service.

Install the app, connect your store to your WarpSearch organization, and add the **WarpSearch**
block to your search page in the theme editor. Your catalog is indexed and kept in sync
automatically. There is nothing to host and no API key to copy.

- **Instant results** as shoppers type, ranked by relevance across titles, SKUs, vendors, tags
  and descriptions
- **Faceted navigation**: vendor, product type, tags, collections, price range and availability
- **Sorting** by relevance, price, newest or title, with paging
- **Always current**: product, price and inventory changes arrive through Shopify webhooks;
  a daily reconciliation repairs anything missed
- **Private by design**: the storefront searches through Shopify's signed app proxy, so no
  search credentials reach the browser, and no customer data is collected
- Works with **Online Store 2.0 themes** through a theme app extension; no theme code changes

Docs: [warpsearch.io/docs/integration-shopify](https://warpsearch.io/docs/integration-shopify) ·
Plans: [warpsearch.io/use-cases/ecommerce](https://warpsearch.io/use-cases/ecommerce) ·
Support: [hello@warpsearch.io](mailto:hello@warpsearch.io)

## For merchants

1. Install WarpSearch from the Shopify App Store, or start from **Console > Integrations** at
   [warpsearch.io](https://warpsearch.io/console/integrations).
2. Approve the permissions, then sign in to WarpSearch (or create a free account) and confirm the
   organization the store belongs to.
3. WarpSearch creates a dedicated collection and indexes the catalog. Progress, resync and
   disconnect are under **Console > Integrations**.
4. In **Online Store > Themes > Customize**, add the **WarpSearch** block to the search template
   (or any page). Set the placeholder, results per page and "Highlight matches" (marked title
   words and a matching description snippet, on by default) in the block settings.

The storefront endpoint is `/apps/warpsearch/search`, with parameters `q`, `vendor`,
`product_type`, `tag`, `collection` (repeatable), `min_price`, `max_price`, `available=1`,
`sort` (`relevance`, `price_asc`, `price_desc`, `newest`, `title`), `from`, `size` and
`highlight=0` (no highlighting). Each product carries `highlight: { title, snippet }`: raw text with
`<mark>` tags, which the widget renders as text nodes and its own `mark` elements, never as HTML.

Permissions: `read_products` (catalog sync), `read_inventory` (stock updates) and
`write_app_proxy` (storefront search). Uninstalling the app removes the store's indexed products
and credentials.

## What is in this repository

| Path | Purpose |
|---|---|
| `shopify.app.toml` | App configuration: scopes, webhooks (including the mandatory compliance topics), app proxy |
| `extensions/warpsearch-search/` | Theme app extension: the search block (Liquid), its script, styles and translations |

The backend (OAuth, webhooks, catalog sync and the app proxy search endpoint) is WarpSearch's
managed service at `connect.warpsearch.io`.

## Development

Requires Node 20+ and a Shopify Partner account with access to the WarpSearch app.

```bash
npm install
npx shopify app config link   # bind to the registered app (fills in client_id)
npx shopify theme check --path extensions/warpsearch-search
npm run deploy                # publishes the configuration and theme extension
```

Translations live in `extensions/warpsearch-search/locales/`; add a `<locale>.json` file with the
same keys as `en.default.json`.

## License

MIT, see [LICENSE](LICENSE). WarpSearch by BigData Boutique: [warpsearch.io](https://warpsearch.io/).

## Transport security and post-quantum readiness

Use HTTPS with certificate and hostname verification enabled. Never disable verification to work around an old runtime or a private CA: install the trusted CA instead. API credentials and indexed documents must not cross plaintext connections.

The storefront uses the shopper’s browser TLS implementation and Shopify’s HTTPS app proxy. The managed ingestion service controls its own runtime.

Hybrid post-quantum TLS combines classical key exchange with ML-KEM. It protects the connection only when both endpoints negotiate a hybrid group (for example, `X25519MLKEM768`); TLS 1.3 or an AES cipher name alone is not evidence of that. Keep the runtime and trust store patched, and verify the negotiated group on the actual production connection. Public endpoints retain compatibility with classical TLS clients during migration, so a successful request alone does not prove PQ protection.

This change does not replace certificate signatures, webhook HMACs or API tokens with post-quantum signatures. Do not add application-level encryption or custom cryptography to the connector.
