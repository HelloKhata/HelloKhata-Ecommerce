import "server-only";
import { decrypt } from "./crypto";
import { env } from "./env";

/** Status used when the ERP could not be reached at all. */
const UNREACHABLE = 0;

/** The ERP refused a request or could not be reached. */
export class ErpError extends Error {
  constructor(
    readonly status: number,
    readonly details: Record<string, unknown>,
  ) {
    super(`ERP ${status}: ${String(details.message ?? "unreachable")}`);
  }

  /** The request may or may not have worked; the same request can be sent again. */
  get isTemporary() {
    return this.status === UNREACHABLE || this.status === 429 || this.status >= 500;
  }
}

type Method = "GET" | "POST" | "PATCH" | "DELETE";
type Reply<T> = { data: T; meta: { total_pages: number } };

async function send(method: Method, path: string, token: string | null, body?: unknown) {
  try {
    return await fetch(`${env().ERP_URL}/api${path}`, {
      method,
      headers: {
        ...(body !== undefined && { "Content-Type": "application/json" }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
  } catch (error) {
    throw new ErpError(UNREACHABLE, { message: String(error) });
  }
}

async function readJson<T>(response: Response): Promise<Reply<T>> {
  const json = await response.json().catch(() => ({}));
  if (!response.ok) throw new ErpError(response.status, json);
  return json;
}

/** Calls the ERP as the signed-in merchant. */
export async function callAsMerchant<T>(
  token: string,
  method: Method,
  path: string,
  body?: unknown,
): Promise<T> {
  return (await readJson<T>(await send(method, path, token, body))).data;
}

/** Reads one page of a list as the signed-in merchant. */
export async function listAsMerchant<T>(token: string, path: string): Promise<Reply<T[]>> {
  return readJson<T[]>(await send("GET", path, token));
}

/** Exchanges the one-time code from the ERP's shop button for that user's access token. */
export async function exchangeShopCode(code: string): Promise<string> {
  const response = await send("POST", "/auth/shop-code/exchange", null, { code });
  return (await readJson<{ accessToken: string }>(response)).data.accessToken;
}

/** The branch from which every website of a business sells. */
export type ErpSettings = { online_branch_id: string; online_branch_name: string };

export type SiteCredentials = { clientId: string; clientSecret: string };

const tokens = new Map<string, { value: string; endsAt: number }>();
const tokenRequests = new Map<string, Promise<string>>();

/** Simultaneous calls share one request, because the ERP allows few token requests a minute. */
async function getSiteToken(site: SiteCredentials): Promise<string> {
  const cached = tokens.get(site.clientId);
  if (cached && cached.endsAt > Date.now()) return cached.value;
  const running = tokenRequests.get(site.clientId);
  if (running) return running;
  const request = requestSiteToken(site).finally(() => tokenRequests.delete(site.clientId));
  tokenRequests.set(site.clientId, request);
  return request;
}

async function requestSiteToken({ clientId, clientSecret }: SiteCredentials): Promise<string> {
  const response = await send("POST", "/v1/auth/token", null, {
    client_id: clientId,
    client_secret: decrypt(clientSecret),
  });
  const { data } = await readJson<{ access_token: string; expires_in: number }>(response);
  tokens.set(clientId, {
    value: data.access_token,
    endsAt: Date.now() + (data.expires_in - 60) * 1000,
  });
  return data.access_token;
}

/**
 * Calls the ecommerce API as a website and returns the raw reply. Temporary failures are
 * retried: every request used here either only reads or carries an ID that the ERP
 * recognises, so nothing is recorded twice.
 */
export async function fetchAsSite(
  site: SiteCredentials,
  method: Method,
  path: string,
  body?: unknown,
): Promise<Response> {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await send(method, `/v1${path}`, await getSiteToken(site), body);
      if (response.ok) return response;
      await readJson(response);
    } catch (error) {
      if (!(error instanceof ErpError)) throw error;
      // The token ended early, for example because the ERP restarted with a new key
      const isOldToken = error.status === 401 && tokens.delete(site.clientId);
      if (attempt >= 3 || !(isOldToken || error.isTemporary)) throw error;
      if (error.isTemporary) await new Promise((done) => setTimeout(done, 400 * attempt));
    }
  }
}

export async function callAsSite<T>(
  site: SiteCredentials,
  method: Method,
  path: string,
  body?: unknown,
): Promise<Reply<T>> {
  return readJson<T>(await fetchAsSite(site, method, path, body));
}

export type ErpProduct =
  | {
      deleted: false;
      sku: string;
      name: string;
      description: string | null;
      brand: string | null;
      category: { category_id: string; name: string; name_bn: string | null } | null;
      unit: { name: string; symbol: string; allow_decimal: boolean } | null;
      price: number;
      tax_rate: number;
      stock: number;
      images: string[];
      updated_at: string;
    }
  | { deleted: true; sku: string };

export type ErpStock = { sku: string; found: boolean; stock: number; price: number };

export type ErpQuote = {
  subtotal: number;
  discount: number;
  coupon_code: string | null;
  tax: number;
  shipping_fee: number;
  total: number;
};

export type ErpOrder = {
  order_id: string;
  sale_id: string;
  status: "confirmed" | "cancelled" | "returned";
  payment_status: "unpaid" | "partially_paid" | "paid" | "partially_refunded" | "refunded";
  delivery_status: "pending" | "processing" | "shipped" | "delivered";
  tracking_number: string | null;
  customer: { name: string; phone: string; address: string | null };
  coupon_code: string | null;
  items: {
    /** Null when the product lost its SKU after the order */
    sku: string | null;
    name: string;
    unit_price: number;
    quantity: number;
    returned_quantity: number;
    total: number;
  }[];
  invoice: {
    invoice_no: string;
    subtotal: number;
    discount: number;
    tax: number;
    shipping_fee: number;
    total: number;
    paid_amount: number;
    refunded_amount: number;
    due_amount: number;
  };
  created_at: string;
};

/** A coupon works in every shop of the business. */
export type ErpCoupon = {
  coupon_id: string;
  code: string;
  type: "PERCENT" | "FIXED";
  value: number;
  max_discount: number | null;
  min_subtotal: number;
  starts_at: string | null;
  /** First moment at which the coupon no longer works */
  ends_at: string | null;
  usage_limit: number | null;
  usage_limit_per_customer: number | null;
  times_used: number;
  is_active: boolean;
  updated_at: string;
};

/** Sales of a store. The ERP also sends cost and profit, which this project does not use. */
export type ErpSummary = {
  /** Without cancelled orders */
  orders: number;
  /** After discounts, with tax and delivery, before returns */
  gross_sales: number;
};

/** Calls an ERP endpoint that needs no sign-in. */
export async function callPublic<T>(path: string): Promise<T> {
  return (await readJson<T>(await send("GET", path, null))).data;
}
