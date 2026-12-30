# Release checks

Windows, Node 26.15.1, npm 11.21.3 and installed Edge via Playwright. Test fixtures are separate from the actual owner database. The desktop and mobile screenshots use demo branding and empty sales metrics.

| Run | Observed result |
|---|---|
| npm.cmd run typecheck | Passed TypeScript compilation checks |
| npm.cmd test | Store, owner, platform, data isolation, offline site package and recovery tests passed |
| npm.cmd audit | Reported zero known dependency vulnerabilities during this run |
| npm.cmd run measure | Lighthouse 13.9.1 mobile lab run against the local demo. 98 performance, 100 accessibility, 100 best practices, 100 SEO. LCP 2.3 seconds, CLS 0.002 |
| Start-BakeFlow.cmd | Started on 127.0.0.1 port 4321. Edge loaded the demo, editor, business page, owner, platform and bloom store with HTTP 200 |

## Added in 0.2

The workflow test exercised the sales walkthrough, monthly tier selection, delivery-zone editing, rejection of unserved PIN codes, planning and fee carry-through to checkout. It checked the cake builder at all eight widths.

An English and Hindi ₹1,575 test enquiry was generated locally. Import created an unpaid draft and duplicate detection blocked the same reference. An owner changed the estimate to ₹1,600. The customer quote was rendered to a test PDF and inspected. A booked time became unavailable, including for a shopper who had previously reached review. The API rejected a second confirmed booking at capacity. Cancelling the first reopened the slot. This used synthetic data and direct browser tests. No live WhatsApp message was sent.

## Public demo

- Ran `npm.cmd run netlify` and `node tests/public.mjs`. The 20-file bundle includes a static Netlify form definition. Local Edge checks covered widths 320, 390, 768 and 1440, package selection, invalid input, field matching, encoded data, a simulated 503, retry without data loss and success. At 390 × 844 the sample bakery priced a 1 kg Belgian Chocolate birthday cake at ₹1,450 and reached the disabled WhatsApp preview. The test uses the deployment's content security policy on port 4362.
- Selected Starter via the live pricing link and sent one labelled internal enquiry. The public page confirmed submission, Netlify listed it as verified and the business Gmail inbox received the matching bakery name, email, package and message.
- Verified the [live homepage](https://bakeflowindia.netlify.app/) and [sample bakery](https://bakeflowindia.netlify.app/demo/) with signed-out HTTP requests. Both returned 200 and the deployed scripts, stylesheet, logo, share image and cover matched the local build. The editor, owner and admin paths returned 404. Checked the live storefront link and ₹1,450 price in the browser.
- Verified the homepage, sample bakery and website enquiry QR image patterns against the corresponding public URLs. A physical phone scan still needs testing.

## Coverage

- Checked document widths at 320, 360, 390, 430, 768, 1024, 1440 and 1920 pixels across the storefront, editor, marketing page and dashboards. Visually inspected selected desktop and mobile screenshots, builder and brochure. These checks do not certify every modal at every size.
- Tested language switching, Hindi text in a heart sketch, menu search, share QR availability, Escape, draft save, standalone export under offline browser conditions, holidays, blocked slots, quantity-one price and URL encoding. A ₹650 per 500 g cake at 1 kg plus ₹150 birthday design and ₹80 delivery gave ₹1,530. Checked the link locally without sending a message.
- Exported a site ZIP. Verified manifest, icon resolution, share URL, service worker and offline reload. No installation on an actual phone was attempted.
- Tested sign-in/out, incorrect password, new password, ingredient costing, order persistence, balance, calendar and history, repeat draft, expense and profit, CSV, reply template, product creation, image selection and removal, changes visible in the live local menu, opt-in bestseller after three delivered test orders, rejected stale and mismatched saves and invalid menu data.
- Created a second test tenant, recorded a subscription payment, checked owner access restrictions and tenant scoping, suspended an account and verified session revocation. Saved and removed a test demo request. Tested a SQLite snapshot, restore and session removal.
- Automated axe scan on the demo reported no violations. The storefront test checks page and console errors. Dashboard tests check page exceptions. Keyboard smoke coverage is partial. No exhaustive screen reader, device, printed receipt or cross-browser certification.
- Early uncompressed fixture scored 74 performance. Separating image delivery and compressing the demo HTML improved the final local-server result. Hosting, photos, network conditions, exported HTML and third-party browser policies will affect results. See measured.json for machine-readable output.

Run the tests again after changes. They regenerate demo images and the offline example. Run node tests/brochure.mjs to refresh the PDF from the editable brochure.
