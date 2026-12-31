# Hello Khata Shops

Online shops for Hello Khata merchants. One Next.js app serves the platform (sign-up and dashboard) and every shop, each on its own subdomain. Products, stock, orders, invoices, coupons and customers live in the ERP; this project stores only the websites themselves.

## Run it on your computer

You need Node.js 22, Docker, and the ERP running with `ECOMMERCE_ENGINE_ENABLED=true`.

```bash
cp .env.example .env         # then set SHOPS_DB_PASSWORD, the same password in DATABASE_URL, and APP_KEY
docker compose up -d --wait  # database on port 5433
npm install
npx prisma migrate deploy
npm run dev
```

Open http://localhost:4000. A shop opens at `http://<its-address>.localhost:4000`; Chrome, Edge and Firefox need no extra setup for that.

| Command             | Purpose                                                        |
| ------------------- | -------------------------------------------------------------- |
| `npm run dev`       | Development server                                             |
| `npm run build`     | Production build; `npm start` runs it                          |
| `npm test`          | Unit tests                                                     |
| `npm run typecheck` | Type check. After adding a page, run `npx next typegen` before |
| `npm run lint`      | ESLint                                                         |
| `npm run format`    | Prettier                                                       |

## Where things are

| Path                  | Content                                          |
| --------------------- | ------------------------------------------------ |
| `src/proxy.ts`        | Sends each domain to the platform or to a shop   |
| `src/app/(platform)`  | Landing page, sign-in, dashboard                 |
| `src/app/shop`        | Pages of every shop                              |
| `src/themes`          | One folder per theme                             |
| `src/lib/erp.ts`      | All calls to the ERP                             |
| `src/lib/catalog.ts`  | Copy of the products, updated while people visit |
| `src/lib/checkout.ts` | Totals and placing orders                        |
| `src/lib/merchant.ts` | Dashboard sessions and who may manage which shop |
| `src/i18n`            | All texts, in Bangla and English                 |

## How it works

- **Sign-in:** the merchant's browser signs in to the ERP directly. This server receives only the ERP token, so passwords never pass through it.
- **Shop button in the ERP:** signs the merchant in without a login page. See below.
- **Creating a shop** creates its access in the ERP. A business can have one shop. If it is disconnected in the ERP, the merchant can create a new one. The client secret is stored encrypted with `APP_KEY`.
- **Permissions:** every dashboard page asks the ERP which websites the user may manage.
- **Branch:** every shop of a business sells from one ERP branch, at first the main one. The merchant changes it in the settings; the ERP stores it, and only new orders go to the new branch.
- **Choosing products:** the merchant ticks what the website sells (`Product.isShown`). New products from the ERP stay hidden until then, and an update never changes the choice.
- **Products** are copied for fast pages and search. A visit starts an update if the last one is over a minute old. Cart and checkout always use live prices and stock.
- **Wishlist:** the visitor's browser remembers the SKUs in a cookie, up to 50 per shop. The wishlist page always uses live prices and stock.
- **Orders** are saved here before they are sent, so a retry after a lost reply cannot create a second order.
- **Coupons** are created and changed in the dashboard, and the ERP checks them at checkout.
- **Refunds:** the merchant records returned products and money given back. The ERP does the stock and accounts; no money is sent.
- **Policy pages** start with a suggested text in the shop's language. Customers see nothing until the merchant saves them, and an empty one is hidden.
- **Custom code:** the merchant can add code to the header, body and footer of every shop page, for example for Google Analytics or a Facebook pixel. It is checked for unclosed tags, not for what it does. It runs only on the shop's subdomain, never in the dashboard.
- **Shared links** carry the product's picture and price text, and structured data tells Google price and stock.
- **Design:** the merchant edits a draft. Publishing copies it to the live design.

## Shop button in the ERP

A merchant who is signed in to the ERP clicks the button and lands in the dashboard here:

1. The ERP's page asks the ERP for a one-time code (`POST /api/auth/shop-code`). It works once, for one minute.
2. The page posts the code to `/connect` here in a new tab.
3. This server exchanges the code for an access token (`POST /api/auth/shop-code/exchange`) and starts the session.

Set `ERP_APP_URL` to the address merchants see in their browser when they use the ERP. Codes from any other website are refused.

Code for the button in the ERP's frontend. Call `openShops` directly from the click, otherwise the browser blocks the new tab:

```ts
const ERP_API = "http://localhost:8000/api"; // the ERP's API
const SHOPS_URL = "http://localhost:4000"; // this platform

export async function openShops() {
  const tab = window.open("", "hello-khata-shops");
  try {
    const response = await fetch(`${ERP_API}/auth/shop-code`, {
      method: "POST",
      credentials: "include",
      // If your app keeps the token itself instead of using cookies:
      // headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!response.ok) throw new Error(`Shop code failed: ${response.status}`);
    const { data } = await response.json();

    const form = document.createElement("form");
    form.method = "POST";
    form.action = `${SHOPS_URL}/connect`;
    form.target = "hello-khata-shops";
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = "code";
    input.value = data.code;
    form.append(input);
    document.body.append(form);
    form.submit();
    form.remove();
  } catch (error) {
    tab?.close();
    throw error; // show your usual error message
  }
}
```

The ERP's pages must not use the referrer policy `no-referrer`, because the browser then hides which website sent the code.

## Add a theme

1. Create `src/themes/<id>/index.tsx` with the components described in `src/themes/types.ts`.
2. Add the ID to `THEME_IDS` in `src/lib/design.ts` and register the theme in `src/themes/index.ts`.
3. Add its name in both languages to `themes` in `src/i18n/platform.ts`, and a drawing to `ThemeSketch` in `src/components/platform/design-form.tsx`.

Cart, checkout and order tracking are shared pages and need no work.

## Put it online

- Point the domain **and** `*.domain` to the server, with a wildcard TLS certificate.
- The reverse proxy must pass the original `Host` header on. Set `CLIENT_IP_HEADER` to the header in which it puts the visitor's IP, and make sure it overwrites what visitors send.
- `ERP_APP_URL` must be the ERP website's public address, over https. Without it the shop button in the ERP does not work.
- `ERP_URL` must be reachable from merchants' browsers, over https.
- Back up the database **and** `APP_KEY`. Without the key, no shop can reach the ERP.
- With more than one server, set the same `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` on all of them.
