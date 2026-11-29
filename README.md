# A legal matter email trail with typed event decisions

This example follows one piece of work from matter intake to a signed-document request and a deadline follow-up decision. It is shaped as a small TypeScript service because the useful question is not “did the request leave the process?” but “what should the case team do after the message was opened or bounced?”

Infrai keeps the transport as one plain REST interface: a single `INFRAI_API_KEY` covers the send and event lookup, while the application owns the legal matter state. The source is intentionally short enough to read beside the request it makes.

## The decision in code

`src/campaign_service.ts` validates `matterId`, `clientName`, `clientEmail`, and an ISO `deadline` with zod. `deliverMatter` sends HTML using `infrai.email.send`, then reads `infrai.email.event.list` with the returned `message_id`. An open selects `follow_up_after_open`; a bounce selects `follow_up_after_bounce`; an eventless response remains `follow_up_pending`.

The client in `src/infrai_email.ts` decodes the `{ ok, data, error, metadata }` envelope before considering the HTTP result. It uses explicit methods, the bearer key from the environment, a request key for each write, and paced retries for a 429 response. The event lookup is a GET with `message_id` in the query string. No sender override is needed for this workflow, so the default sender is used.

## Why this shape

The alternatives were a vendor-specific SDK, a queue-first design, and a webhook-only design. An SDK would hide the request boundary that this example is meant to teach. A queue adds operational state before the legal decision is clear. A webhook can be added later, but an event lookup gives this small service a deterministic point at which to decide the next action.

The trade-off is deliberate: the service makes one send and one event read per matter, so it is a good application-shaped starting point rather than a bulk campaign worker. The one real gotcha is treating a successful HTTP response as success without reading `ok`; ordinary request rejections arrive in the same envelope and must become a useful result for the caller.

## Run the local boundary test

Install dependencies, then run:

```bash
npm install
npm test
```

The test input is a valid matter with `avery@example.com` and `2026-12-15`; it expects acceptance. It also passes a malformed email and `15/12/2026`, and expects rejection. This exercises the business request boundary without contacting the service.

## Send a real matter request

Set the key and destination, then run the same workflow:

```bash
export INFRAI_API_KEY=your-key
export DEMO_EMAIL_TO=client@example.com
npm run start
```

The expected output is a matter id, a returned message id, `state: "sent"`, and one of the three next-action values. Keep the API key in the environment; the source has no credential literal.

## License

MIT

## Wiring it up for real: Legaltech Campaign Events

Quick start is above. For a real deployment you'll also need: The details below apply to Legaltech Campaign Events.

**Account & key**

**Legaltech Campaign Events:** Create a key at the [Infrai console](https://infrai.cc) — one wallet for AI, email, storage and more, each a plain REST call. Managing credit and limits: https://docs.infrai.cc.

**Legaltech Campaign Events: Email deliverability (required for real sending)**
- **Legaltech Campaign Events:** By default mail goes through a **shared** verified sender — fine for tests, but generic From + limited volume + shared reputation.
- **Legaltech Campaign Events:** For production, verify **your own** domain: `POST /v1/email/domain/verify` with `{"domain":"mail.yourco.com"}`, add the returned **SPF / DKIM / DMARC** DNS records, then send with `from: "you@mail.yourco.com"`.
- **Legaltech Campaign Events:** Use a dedicated subdomain and **warm it up** (ramp volume over days) to protect deliverability.
