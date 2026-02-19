# AI Email Energy Auditor

A Next.js web app that analyzes a drafted email against the recipient’s **Insights Discovery** personality profile and uses an LLM to suggest “color-correct” rewrites.

## Tech stack

- **Frontend:** Next.js (App Router), Tailwind CSS
- **Backend:** Next.js API Routes
- **APIs:** Insights API (AWS Sig v4), Fireworks AI or OpenAI for audit/rewrites

## Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Environment variables**

   Copy `.env.example` to `.env` and set:

   - `INSIGHTS_ACCESS_KEY_ID` / `INSIGHTS_SECRET_ACCESS_KEY` (or `INSIGHTS_ACCESS_KEY` / `INSIGHTS_SECRET_KEY`)
   - `INSIGHTS_REGION` (e.g. `eu-west-1`), `INSIGHTS_SERVICE_NAME` (e.g. `execute-api`)
   - `INSIGHTS_BASE_URL=https://api.demo.developers.insights.com`
   - **LLM (use one):** `FIREWORKS_API_KEY` ([Fireworks AI](https://fireworks.ai)) or `OPENAI_API_KEY` for the audit/rewrite

   If you get **"The security token included in the request is invalid"**, the demo may expect only the API key. Set `INSIGHTS_USE_API_KEY_ONLY=true` in `.env` to send only the `x-api-key` header (no AWS Sig v4). If it still fails, your AWS credentials may be wrong or revoked—confirm with Insights that your Access Key ID and Secret are valid for the demo API.

3. **Run**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## Features

- **Recipient profile:** Enter recipient email and load their Insights colour scores (Cool Blue, Earth Green, Sunshine Yellow, Fiery Red).
- **No profile:** If no profile exists, you can generate an **Evaluator URL** (via `POST /v2/evaluators`) to send to the recipient.
- **Draft + audit:** Paste your draft email and click **Perform Audit**. The app sends the draft and recipient profile to the LLM, which returns:
  - Current “energy” of the draft (colour breakdown)
  - Sentences that may clash with the recipient’s style
  - Two “color-corrected” versions of the email.

All Insights API calls use the demo base URL and AWS Signature Version 4 (via the `aws4` package).
