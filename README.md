# pasjonacirekrutacji

## Contact form

`functions/api/lead.js` (Cloudflare Pages Function) sends each lead to the client's mailbox through Resend and to Telegram. If one channel fails, the other still gets the lead; the reason is in the function logs.

Set in Cloudflare: Settings > Variables and secrets > Production, then redeploy.

| Name | Type | Value |
|---|---|---|
| `RESEND_API_KEY` | Secret | API key from Resend |
| `LEAD_TO_EMAIL` | Text | Mailbox for leads; several addresses separated by commas |
| `LEAD_FROM_EMAIL` | Text | Sender on a domain verified in Resend |
| `BOT_TOKEN` | Secret | Token from @BotFather |
| `CHAT_ID` | Secret | Chat or group that gets the leads |
