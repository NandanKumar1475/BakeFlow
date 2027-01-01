# Working with IcingDesk Studio

Open [Owner](https://icingdesk.bakeflowindia.workers.dev/owner) and choose **Studio**. The [public sample](https://icingdesk.bakeflowindia.workers.dev/) uses example costs and contains no private recipes.

## Price a cake

1. Save a recipe in Overview. Enter pack price, pack size and quantity used in the same unit. Include labour and overhead. Updating a saved ingredient to a higher unit price shows a warning.
2. In **Studio → Quotes**, enter the customer's budget, desired margin and any extra cost. Each option uses one batch and rounds up to at least the existing sale price. The customer reply excludes internal costs.
3. Draft an order, check the product, date, quantity and total. Changing batches updates cost only. Add hands-on minutes to see estimated profit per hour. Profit depends on the costs you enter and excludes unrecorded expenses.
4. In Orders, expand **Quote approval**. Enter only customer-facing details. Copy the request, check the sender and paste the matching reply. This is a manual record. Confirm bookings separately. A changed order description, contact, price, date, time or product resets approval.

## Plan the day

Use one Ingredients row per ingredient. Names must match the recipe and units must match manually. A gram and a kilogram are treated as different quantities without any automatic conversion.

- Link a recipe, set batches and enable deduction on each applicable order. The order stores a copy of the costs and quantities.
- **Kitchen** groups open work by handover date. The shopping list covers confirmed, undeducted batches through that date. Check missing or duplicate stock rows before buying.
- Moving a tracked order to Preparing, Ready or Delivered deducts stock once. A shortage blocks saving. Correct returns, cancellations after preparation and waste manually.
- Set daily minutes and delivery limits in Kitchen. Only recorded minutes and marked deliveries count. Delivered bookings still count toward daily limits. Keep customer slot limits in Store.

## Bring customers back

- Use **Growth** for annual birthday and anniversary reminders with permission, festival deadlines and offer drafts. Review and send messages yourself. A leap-day occasion falls on March 1 in other years.
- Choose the reward interval in Growth, then record complimentary extras in Customers. Shared phone numbers share a balance. Changing the rule recalculates rewards.
- Copy a reorder link from an order for an available product on a published menu. Customers select options at current prices. Links include only the storefront and product name. The design gallery uses existing cake photos.

Membership payments remain disabled. Netlify is the [backup](https://bakeflowindia.netlify.app/owner). Both sites use the same workspace data with separate sessions. See [recovery](launch.md). Keep a private backup before rollback. Older releases may reject new Studio fields, so restore a compatible build or fix forward without removing saved records.


## Try the new workspace tools

- [Try a practice dashboard](https://icingdesk.bakeflowindia.workers.dev/demo/#practice) with sample bookings and costs. It resets on refresh. Use sample data only. The homepage preview puts the public bakery name and theme in the link fragment. It keeps the preview settings in this tab for signup. It does not create an account.
- New owners with an empty menu can use **Overview → Guided setup**. Add a business number, first cake and pickup slots. Review the image and price before requesting publication. The mobile storefront suggests up to two available, lower-priced non-cake items when the bag includes a cake. Set Cake add-on to Featured to suggest an item first or Never to exclude it. Customers choose whether to add it.
- In **Chat & quotes**, paste a conversation with permission. English, Hindi and Marathi keyword matching recognises common date, budget, phone, time and cake phrases. Check suggestions manually, especially conflicting messages. Enter base and upgrade costs for up to three customer options. Select options and confirm the brief. Check all prices above budget. Verify deposits separately before recording a payment. Download, print or copy the quote, then save the selected draft separately. An indicated slot is not a reservation.
- Use **Health & reports** for a printable monthly report or delivery CSV. The report shows order counts and current stock and balance alerts across dates. The margin and missing-cost checks use delivered orders in the selected month. This is a planning aid.
- **Festival poster** generates a 1080 × 1350 feed or 1080 × 1920 story PNG with an optional published storefront QR on the device. Verify the product, price and image rights before posting.
- Choose English, Hindi or Marathi in the language menu. Storefront and workspace controls, signup, order forms, quotes and report labels use the selected language. Product names, customer text, imported messages and identifiers keep their original wording. Language changes in the practice dashboard reset on reload. Check free-text replies before sharing.

## Customer access and consent

1. In a published store, open **Orders → Customer tracking & feedback** and create a private link. Send it to the intended customer only. Anyone holding the link or QR can read the order stage, date, time and loyalty progress for 30 days. Shared phone numbers share one loyalty balance. The link expires independently of delivery.
2. The customer can submit feedback once after delivery. Anyone with the link can do this. Verify the source yourself. Check for personal information before publishing. Only consented reviews can be published. Reload Orders to see new feedback. Hide a review or revoke the link to remove it. Revocation deletes its feedback. A backup restore also removes these links and feedback.
3. **Invite a baker** provides a link for a published bakery. A signup only credits the referrer if the new owner opts in. Badges are based on registrations, without cash rewards or discounts.
4. To volunteer a homepage story, submit it from a published bakery with consent. Admin reviews the submission before displaying it. A maximum of four current stories are shown. Withdraw via the same field. No sample reviews are presented as real experiences.

Membership billing remains disabled. For site support, email bakeflowindia@gmail.com. Never include recovery codes, tracking URLs or customer details in support requests.
