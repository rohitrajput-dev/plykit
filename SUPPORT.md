# Plykit support setup

1. In Cloudflare Email Service, check that plykit.ashtrashastrartham.surf is active for **sending**, and that your actual receiving inbox is a verified destination. Leave the existing support alias and its forwarding rule alone.
2. In Workers & Pages, open the Worker serving Plykit. Under Settings → Variables and Secrets add a Secret named SUPPORT_TO whose value is your verified receiving inbox. Save and deploy. Do not put the address or an API token in GitHub. This feature uses a binding and requires no SMTP password.
3. Merge the update at repository root. Keep your existing Worker name, routes and other settings. If your wrangler.jsonc differs from the supplied base, copy the send_email and ratelimits entries into your configuration, preserving other bindings and using an unused rate namespace ID. The ZIP defaults to plykit. Use the existing npm run build and Worker deployment. Named environments require their own bindings and secret.
4. After the build, open Support and submit one non-sensitive test. Check both inbox and junk. Accepted means the email service accepted the request. Inbox placement depends on the recipient. If needed mark the message as legitimate and add support@plykit.ashtrashastrartham.surf to contacts. Inspect the original message for SPF, DKIM and DMARC results.

The popup collects a message, a read-only General or tool tag, an optional screenshot and an optional reply email. When provided, the address is included in Reply-To and the message body. Verify the recipient before replying. Your mail app normally exposes your sending address. No automatic reply is sent. Cloudflare handles normal network metadata. The Worker uses the connecting IP for short-lived rate limiting, sends plain text to the configured address, and writes no message logs or database records. The receiving inbox retains messages. Limits are approximate and local to each Cloudflare location, five per minute per IP and five total per minute per location. Consider Turnstile if abuse appears. A missing secret disables delivery.

## Checking screenshots

Choose a non-sensitive PNG, JPEG or WebP up to 10 MiB and 24 megapixels. Send remains disabled while the preview is being prepared. The browser flattens transparency onto white, limits the long edge to 1920 pixels and encodes a JPEG up to 1 MiB. If the preview fails, the selection is cleared and an error appears. You can retry or send without an image.

The Worker passes binary JPEG content to the Cloudflare email binding as a file attachment named screenshot.jpg with the image/jpeg media type. The plain-text message has no embedded remote image. Look in the attachment list. If your inbox shows a blocked preview, check whether the file downloads and opens. If it does, the mail client's preview or filtering may be the cause. If it does not, inspect the original message for the image/jpeg MIME part and attachment filename. Do not disable general mailbox protections.

The thank-you screen means Cloudflare accepted the submission. Spam filtering, attachment inspection and delivery can still be affected by the receiving provider.
