# QETAA — Product Requirements & UX

## Primary users
- Customers looking for a specific car or phone part.
- Parts shops and independent sellers.
- Platform operators managing catalog, stock, orders, and seller verification.

## MVP journeys
### Customer
1. Choose automotive parts or phone parts.
2. Search by part name, OEM/part number, vehicle/device, or category.
3. Review product details, compatibility evidence, seller, stock, and price.
4. Buy available stock or submit a sourcing request.
5. Track order/request status.

### Seller
1. Apply to become a seller.
2. Submit business/contact information for review.
3. Add products and stock after approval.
4. Receive and process orders.
5. Update fulfillment status.

### Administrator
1. Review seller applications.
2. Moderate catalog entries and part-number duplicates.
3. Manage platform-owned inventory and orders.
4. Route sourcing requests to eligible sellers.
5. Resolve disputes and maintain audit history.

## Homepage information architecture
- Header: QETAA mark, main categories, search, account, cart.
- Hero: clear value proposition and prominent search.
- Category entry cards: automotive parts and smartphone parts.
- Service strip: verified sellers, sourcing requests, clear order tracking.
- Featured products: only real, approved catalog data in production.
- Footer: about, contact, policies, seller onboarding.

## Catalog data rules
- Automotive fitment must be represented as structured make/model/year/engine/trim data where available.
- Phone compatibility must be linked to exact manufacturer/model/variant.
- OEM and alternate part numbers should be normalized and searchable.
- Products need condition, manufacturer/brand, photos, seller, stock, price, and currency.
- Never infer compatibility from a product title alone.

## Order and sourcing states
- Order: pending, confirmed, processing, shipped, delivered, cancelled, refunded.
- Sourcing request: submitted, reviewing, quoted, accepted, unavailable, closed.
- Seller: pending_review, approved, rejected, suspended.

## MVP exclusions
- No automatic fitment claims without verified data.
- No payment gateway integration until provider, fees, and regulatory requirements are reviewed.
- No paid search, SMS, email, or hosting add-ons without explicit cost approval.
- No live supplier integrations in the initial scaffold.

## Acceptance criteria
- Responsive from small mobile screens to desktop.
- Arabic RTL layout and accessible controls.
- Search and category filters work on catalog data.
- Product details show source, stock, price, and compatibility evidence.
- RLS prevents cross-seller access to private seller/order records.
