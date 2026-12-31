# Working with IcingDesk Studio

Open [Owner](https://bakeflow.bakeflowindia.workers.dev/owner) and choose **Studio**. The [public sample](https://bakeflow.bakeflowindia.workers.dev/) uses example costs and contains no private recipes.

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
