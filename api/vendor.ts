// POST /api/vendor/request: email a vendor document (the W-9) to whoever asks, and log every request.
//
// Customers' finance teams set Earendil up as a vendor and need our tax form. The page earendil.com/vendor
// asks for their email address; this handler emails the signed PDF from the private R2 bucket to that address,
// records the request in D1 and sends a copy of the record to VENDOR_NOTIFY. Bank details are never sent here.

export interface VendorEnv {
  RESEND_API_KEY: string;
  /** Private R2 bucket with the signed documents, e.g. earendil-works/w9.pdf. */
  VENDOR_DOCS: R2Bucket;
  /** D1 database with the vendor_requests log (migrations/0001_vendor_requests.sql). */
  VENDOR_DB: D1Database;
  /** Sender, on a domain verified in Resend. */
  VENDOR_FROM?: string;
  /** Where replies go. */
  VENDOR_REPLY_TO?: string;
  /** Comma-separated addresses that get a copy of every request. */
  VENDOR_NOTIFY?: string;
}

interface VendorDocument {
  /** Object key in VENDOR_DOCS. */
  key: string;
  /** Attachment file name. */
  filename: string;
  /** Human name, used in the email. */
  title: string;
}

interface VendorEntity {
  legalName: string;
  documents: Record<string, VendorDocument>;
}

// The entities and documents we hand out. Replace a document by uploading a new PDF under the same key.
// TODO before merge: confirm the legal name (must match the signed W-9).
export const ENTITIES: Record<string, VendorEntity> = {
  "earendil-works": {
    legalName: "Earendil Works",
    documents: {
      w9: { key: "earendil-works/w9.pdf", filename: "Earendil-Works-W-9.pdf", title: "IRS Form W-9" },
    },
  },
  // Later, for example:
  // "earendil-works-gmbh": {
  //   legalName: "Earendil Works GmbH",
  //   documents: {
  //     w8bene: { key: "earendil-works-gmbh/w8bene.pdf", filename: "Earendil-Works-GmbH-W-8BEN-E.pdf", title: "IRS Form W-8BEN-E" },
  //   },
  // },
};

const LIMITS = {
  /** Requests per client IP per hour. */
  perIpPerHour: 5,
  /** Emails sent to one address per day. */
  perEmailPerDay: 3,
};

const DEFAULT_FROM = "Earendil <vendor@earendil.com>";
const DEFAULT_REPLY_TO = "vendor@earendil.com";

type Json = (data: Record<string, unknown>, status: number) => Response;

interface RequestBody {
  email?: unknown;
  company?: unknown;
  entity?: unknown;
  document?: unknown;
  website?: unknown; // honeypot
}

export function isValidEmail(email: string): boolean {
  if (email.length > 254 || /\s/.test(email)) return false;
  const at = email.lastIndexOf("@");
  if (at < 1) return false;
  const domain = email.slice(at + 1);
  const dot = domain.lastIndexOf(".");
  return dot > 0 && domain.length - dot - 1 >= 2;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

async function sendEmail(
  env: VendorEnv,
  message: {
    to: string[];
    subject: string;
    text: string;
    attachments?: { filename: string; content: string }[];
  }
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: env.VENDOR_FROM || DEFAULT_FROM,
      reply_to: env.VENDOR_REPLY_TO || DEFAULT_REPLY_TO,
      ...message,
    }),
  });
  const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
  if (res.ok && body.id) return { ok: true, id: body.id };
  return { ok: false, error: `${res.status} ${body.message || ""}`.trim() };
}

async function countSince(env: VendorEnv, column: "ip" | "email", value: string, seconds: number, onlySent: boolean) {
  const row = await env.VENDOR_DB.prepare(
    `SELECT COUNT(*) AS n FROM vendor_requests WHERE ${column} = ?1 AND created_at > ?2${onlySent ? " AND status = 'sent'" : ""}`
  )
    .bind(value, new Date(Date.now() - seconds * 1000).toISOString())
    .first<{ n: number }>();
  return row?.n ?? 0;
}

interface LogEntry {
  email: string;
  company: string;
  entity: string;
  document: string;
  status: string;
  detail?: string;
  resendId?: string;
}

async function logRequest(env: VendorEnv, request: Request, entry: LogEntry): Promise<string> {
  const createdAt = new Date().toISOString();
  await env.VENDOR_DB.prepare(
    `INSERT INTO vendor_requests (created_at, email, company, entity, document, status, detail, resend_id, ip, country, user_agent)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)`
  )
    .bind(
      createdAt,
      entry.email,
      entry.company,
      entry.entity,
      entry.document,
      entry.status,
      entry.detail ?? null,
      entry.resendId ?? null,
      request.headers.get("CF-Connecting-IP") || "",
      (request as Request & { cf?: { country?: string } }).cf?.country || "",
      (request.headers.get("User-Agent") || "").slice(0, 300)
    )
    .run();
  return createdAt;
}

export async function handleVendorRequest(
  request: Request,
  env: VendorEnv,
  ctx: ExecutionContext,
  json: Json
): Promise<Response> {
  if (request.method !== "POST") return json({ ok: false, error: "method_not_allowed" }, 405);

  let body: RequestBody;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: "invalid_json" }, 400);
  }

  const email = String(body.email ?? "").trim().toLowerCase();
  const company = String(body.company ?? "").trim().slice(0, 200);
  const entityId = String(body.entity ?? "");
  const documentId = String(body.document ?? "");
  const base = { email, company, entity: entityId, document: documentId };

  // Bots fill the hidden field: pretend it worked, send nothing.
  if (String(body.website ?? "") !== "") {
    await logRequest(env, request, { ...base, status: "honeypot" });
    return json({ ok: true }, 200);
  }

  if (!isValidEmail(email)) return json({ ok: false, error: "invalid_email" }, 400);
  const entity = ENTITIES[entityId];
  const doc = entity?.documents[documentId];
  if (!entity || !doc) return json({ ok: false, error: "unknown_document" }, 400);

  const ip = request.headers.get("CF-Connecting-IP") || "";
  if (
    (ip && (await countSince(env, "ip", ip, 3600, false)) >= LIMITS.perIpPerHour) ||
    (await countSince(env, "email", email, 86400, true)) >= LIMITS.perEmailPerDay
  ) {
    await logRequest(env, request, { ...base, status: "rate_limited" });
    return json({ ok: false, error: "rate_limited" }, 429);
  }

  const object = await env.VENDOR_DOCS.get(doc.key);
  if (!object) {
    await logRequest(env, request, { ...base, status: "missing_document", detail: doc.key });
    return json({ ok: false, error: "document_unavailable" }, 503);
  }
  const pdf = new Uint8Array(await object.arrayBuffer());

  const sent = await sendEmail(env, {
    to: [email],
    subject: `${entity.legalName}: ${doc.title}`,
    text: [
      "Hello,",
      "",
      `Attached is the signed ${doc.title} for ${entity.legalName}, as requested on earendil.com/vendor.`,
      "",
      "Company details and our other documents are at https://earendil.com/vendor. For anything else, reply to this email.",
      "",
      "We never change our bank details by email alone. If you receive such a request, please verify it with us before paying.",
      "",
      "Earendil",
    ].join("\n"),
    attachments: [{ filename: doc.filename, content: bytesToBase64(pdf) }],
  });

  const status = sent.ok ? "sent" : "send_failed";
  const createdAt = await logRequest(env, request, {
    ...base,
    status,
    detail: sent.ok ? undefined : sent.error,
    resendId: sent.ok ? sent.id : undefined,
  });

  const notify = (env.VENDOR_NOTIFY || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (notify.length) {
    ctx.waitUntil(
      sendEmail(env, {
        to: notify,
        subject: `[vendor] ${doc.title} ${status} to ${email}`,
        text: [
          `Time:     ${createdAt}`,
          `Email:    ${email}`,
          `Company:  ${company || "-"}`,
          `Entity:   ${entity.legalName}`,
          `Document: ${doc.title}`,
          `Status:   ${status}${sent.ok ? "" : ` (${sent.error})`}`,
          `Country:  ${(request as Request & { cf?: { country?: string } }).cf?.country || "-"}`,
        ].join("\n"),
      }).then(() => undefined)
    );
  }

  if (!sent.ok) {
    console.error("Vendor document email failed:", sent.error);
    return json({ ok: false, error: "send_failed" }, 502);
  }
  return json({ ok: true }, 200);
}
