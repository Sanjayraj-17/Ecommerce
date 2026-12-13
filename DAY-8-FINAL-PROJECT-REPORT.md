# ShopEase — Day 8 Final Project Report

## 1. Day 8 Objectives

Day 8 concludes the 8-day ShopEase (`ECommerceManagementSystem`) full-stack revision roadmap by focusing on edge-case hardening, UI consistency, responsive layouts across screen sizes, full Customer and Admin workflow verification, frontend and backend regression testing, production build validation, end-to-end SQL Server verification, and project demonstration preparation.

---

## 2. Problems Discovered

During code inspection across the `.NET 10` Web API, Angular standalone frontend, and automated test suites, the following concrete issues were identified:

1. **Missing Add-to-Cart Button Styling (`products.scss`)**: `products.html` applied `.add-to-cart-btn`, but `products.scss` had no rule for it, rendering an unstyled native HTML button on product cards.
2. **Missing Alert/Disabled Styles on Login (`login.scss`)**: Unlike `register.scss`, `login.scss` lacked `.error-message`, `.success-message`, and `button:disabled` styles, causing login errors to render as plain unstyled text.
3. **Global Center Alignment & Double Padding (`app.scss`)**: `main { padding: 48px 40px; text-align: center; }` wrapped every routed component, centering card/form text unexpectedly and shrinking usable width on 320px–600px mobile viewports.
4. **Non-functional Hero CTA & Unused CSS in Home (`home.html`, `home.scss`)**: The hero `Shop Now` button had no `routerLink` or click handler, and `home.scss` exceeded the 4.00 kB component style budget with duplicated rules (`4.57 kB`).
5. **Inactive Product Lookup by ID (`ProductsController.cs`)**: `GET /api/Products` filtered `!p.IsActive` for non-Admin callers, but `GET /api/Products/{id}` still returned inactive products to non-Admins.
6. **Stale Reactive State on Expired JWT (`auth.ts`)**: `Auth.getToken()` cleared expired tokens from `localStorage`, but did not emit `false` / `null` on `isLoggedIn$` and `userRole$` if the session expired mid-tab.
7. **Category Validation, List Flicker & Browsing Gap (`categories.ts`, `categories.html`, `products.ts`)**:
   - Frontend allowed 1-character category names before hitting the backend's 2-character minimum validation (`[StringLength(100, MinimumLength = 2)]`).
   - Category mutations reused the main `loading` signal, temporarily hiding the category list during Add/Update/Delete.
   - Users viewing `/categories` had no direct action to browse products belonging to a category.
8. **Input Whitespace & Open-Redirect Hardening (`login.ts`, `register.ts`)**: Leading/trailing spaces on emails failed `Validators.email`, whitespace-only `fullName` passed `Validators.minLength(3)` before server check, and `returnUrl` did not explicitly reject external `//` URLs.
9. **Empty-State Dead Ends & Error Banner Alignment (`cart.html`, `orders.html`, `checkout.html`)**: Empty Cart and Orders screens lacked a shortcut back to `/products`, Checkout lacked a `Back to Cart` link, and Cart/Orders/Categories error banners lacked flex alignment for their `Retry` buttons.

---

## 3. Edge Cases Handled

- **Authentication & Sessions**:
  - Expired JWT tokens detected in `Auth.getToken()` clear `localStorage` and emit `false`/`null` on `isLoggedIn$` and `userRole$`.
  - Empty forms, whitespace-padded emails (`Login` and `Register`), and whitespace-only `fullName` (`Register`) are trimmed and validated before issuing HTTP calls.
  - `Login` validates `returnUrl` so only internal paths starting with `/` (and not `//`) are used.
- **Products & Images**:
  - `ProductsController.GetById(int id)` returns `404 Not Found` for inactive products when the caller is not in the `Admin` role.
  - `Products.hasValidImage()` validates safe URL schemes (`https://`, `http://`, `/`, `data:image/`) and switches to the fallback visual (`🛍️`) on empty or broken URLs.
- **Categories**:
  - Client-side validation enforces `2–100` characters on category names and `<= 500` characters on descriptions; duplicate-submission and mutation guards (`submitting`) prevent race conditions.
- **Cart & Checkout**:
  - Cart blocks decrementing below `1` without extra API calls and surfaces `400` insufficient-stock responses safely while resetting `isUpdating`.
  - Checkout rejects empty/whitespace-only addresses (`< 10` trimmed characters), guards against double clicks, and surfaces backend empty-cart/stock `400` responses clearly.

---

## 4. UI Improvements

- Added cohesive primary styling and full-row card alignment (`.product-card` flex column + `.add-to-cart-btn`) on `/products`.
- Added `.error-message`, `.success-message`, and `button:disabled` styling to `login.scss`.
- Turned the Home hero `Shop Now` CTA into an interactive `<a routerLink="/products">` matching the existing hero design.
- Added `"Browse Products →"` per category on `/categories` (filtering `/products` by `categoryId` & `category`), `"Browse Products"` / `"Start Shopping"` CTAs on empty Cart and Orders screens, and `"← Back to Cart"` on Checkout.
- Styled flex-aligned Retry error banners on Categories, Cart, and Orders, and separated `submitting` from `loading` in Categories so existing records stay visible during mutations.

---

## 5. Responsive Design Improvements

- Removed global `main { padding: 48px 40px; text-align: center; }` from `app.scss` and added `overflow-x: clip;` so page containers control their own responsive spacing cleanly.
- Updated `header.scss` (`flex-wrap: wrap`, `min-width: 0` on search input, responsive button padding on `<= 600px`) and `navbar.scss` (`gap: 12px 20px` on `<= 600px`) to prevent horizontal overflow on narrow mobile screens (320px–600px).
- Added responsive `.search-banner` wrapping in `products.scss`, `flex-wrap: wrap` on Admin headers/error banners/form actions, and `min-width` + horizontal table scroll wrappers (`.table-wrapper` / `.sales-table-wrapper`) in `admin-inventory.scss` and `admin-products.scss`.

---

## 6. Customer Workflow Verification

| Step | Workflow Action | Verification Method | Result |
|---:|---|---|---|
| 1 | Register Customer account | `Register` + `register.spec.ts` + `AuthServiceTests` | Verified (JWT + `Customer` role stored) |
| 2 | Login as Customer | `Login` + `login.spec.ts` + live `POST /api/Auth/login` (`401` on invalid) | Verified |
| 3 | Browse active products | Live `GET /api/Products` (`4` active items) + `products.spec.ts` | Verified (inactive excluded) |
| 4 | View categories & filter products | Live `GET /api/Categories` (`2` items) + `categories.spec.ts` + `products.spec.ts` | Verified (Admin controls hidden) |
| 5 | Search products from header | `header.spec.ts` + `products.spec.ts` | Verified |
| 6 | Add product to cart | `products.spec.ts` + `CartServiceTests` | Verified |
| 7 | Update cart quantities | `cart.spec.ts` + `CartServiceTests` | Verified |
| 8 | Remove cart item | `cart.spec.ts` + `CartServiceTests` | Verified |
| 9 | Proceed to checkout | `cart.html` + `app.routes.ts` (`authGuard`) | Verified |
| 10 | Enter shipping address | `checkout.spec.ts` (`>= 10` trimmed chars validated) | Verified |
| 11 | Place Cash on Delivery order | `checkout.spec.ts` + `OrderServiceTests` | Verified |
| 12 | Inventory deduction | `OrderRepository.CreateOrderAsync` + `OrderServiceTests` | Verified (atomic transaction) |
| 13 | Cart cleared after order | `checkout.spec.ts` + `OrderRepository` | Verified (`cartCount` reset to `0`) |
| 14 | View order history | `orders.spec.ts` + `order.spec.ts` | Verified |
| 15 | Log out | `header.spec.ts` + `navbar.spec.ts` + `auth.spec.ts` | Verified (`authToken` & role cleared) |

---

## 7. Admin Workflow Verification

| Step | Workflow Action | Verification Method | Result |
|---:|---|---|---|
| 1 | Log in as Admin | `login.spec.ts` + `auth.spec.ts` | Verified (redirects to `/admin`) |
| 2 | Open Admin Dashboard | `app.routes.spec.ts` + `role-guard.spec.ts` + `navbar.spec.ts` | Verified (Customers blocked to `/`) |
| 3 | View dashboard statistics | `admin-dashboard.spec.ts` + `DashboardServiceTests` | Verified |
| 4–7 | Manage/Add/Edit/Activate-Deactivate products | `admin-products.spec.ts` + `ProductServiceTests` + `ProductsControllerTests` | Verified (stock preserved) |
| 8 | Manage categories | `categories.spec.ts` + `CategoriesControllerTests` (Admin `200`/`201`, Customer `403`) | Verified |
| 9–11 | Manage inventory, restock, low/out-of-stock | `admin-inventory.spec.ts` + `InventoryServiceTests` | Verified |
| 12 | View updated dashboard statistics | `admin-dashboard.spec.ts` + `DashboardServiceTests` | Verified |
| 13 | Log out | `header.spec.ts` + `navbar.spec.ts` | Verified (`Admin Dashboard` link hidden) |

---

## 8. Frontend Regression Results

Command executed after all Day 8 edits:

```powershell
npm test -- --watch=false
```

- **Test Files:** `27 passed (27)`
- **Total Tests:** `113 passed (113)`
- **Passed:** `113`
- **Failed:** `0`
- **Skipped:** `0`

---

## 9. Backend Regression Results

Command executed after all Day 8 edits:

```powershell
dotnet test .\ECommerce.Tests\ECommerce.Tests.csproj -c Release
```

- **Total Tests:** `75`
- **Passed:** `75`
- **Failed:** `0`
- **Skipped:** `0`
- **Notes:** Existing NuGet `NU1903` advisory warning on transitive `Microsoft.Bcl.Cryptography` `10.0.2`.

---

## 10. Coverage Analysis

- `package.json` includes `vitest` (`^5.0.0`), but neither `@vitest/coverage-v8` nor `@vitest/coverage-istanbul` is installed in dependencies (`node_modules/@vitest` contains only `mocker` and `spy`).
- Consistent with avoiding unnecessary dependencies, a numeric coverage percentage could not be computed until `npm install -D @vitest/coverage-v8` is added. All 27 frontend test files (`113` tests) cover all 3 guards/interceptors, all 7 services, routing, and all 11 route components.

---

## 11. Production Build Results

Command executed after all Day 8 edits:

```powershell
npx ng build
```

- **Result:** **Succeeded** (`Application bundle generation complete. [4.430 seconds]`)
- **Initial Bundle:** `370.82 kB` raw / `93.48 kB` estimated transfer (`main`: `361.49 kB`, `styles`: `9.33 kB`) + 13 lazy chunks
- **Remaining Warning:** 1 component style budget warning on `src/app/components/home/home.scss` (`4.36 kB` vs `4.00 kB` budget, `362 bytes` over — reduced from `4.57 kB`; `products.scss` budget warning resolved).
- **Output Location:** `D:\ECommerceProject\ECommerce\Frontend\ecommerce-ui\dist\ecommerce-ui`

---

## 12. End-to-End Integration Results

Live verification performed by launching the Release `ECommerce.API` against SQL Server `.\SQLEXPRESS` (`ECommerceCodeFirstDB`) at `http://localhost:5126` (then cleanly stopping the process):

- `GET http://localhost:5126/api/Products` -> **200 OK**: returned `4` active products (`Wireless Mouse`, `laptop`, `Apple AirPods Wireless Earbuds`, `Amazon Echo Plus Smart Speaker`), all `4` with linked `Inventory` records and `imageUrl` values.
- `GET http://localhost:5126/api/Categories` -> **200 OK**: returned `2` real database categories (`fashion`, `electronics`).
- `GET http://localhost:5126/api/Products/999999` -> **404 Not Found**.
- `GET http://localhost:5126/api/Cart` (unauthenticated) -> **401 Unauthorized**.
- `GET http://localhost:5126/api/Dashboard/summary` (unauthenticated) -> **401 Unauthorized**.
- `GET http://localhost:5126/api/Inventory` (unauthenticated) -> **401 Unauthorized**.
- `POST http://localhost:5126/api/Auth/login` (invalid credentials) -> **401 Unauthorized**.

**Checks Not Executed Live Against SQL Server:**
- Authenticated live database write operations (placing real checkout orders, restocking live inventory rows, creating/deleting live products/categories, or resetting passwords) were intentionally skipped during automated verification to preserve existing SQL Server records and because plaintext user passwords are not stored in configuration. Live multi-role JWT authorization enforcement (`Admin` vs `Customer` `403`/`200`) and authenticated business workflows were verified through `CategoriesControllerTests`, `ProductsControllerTests`, service/repository tests, and Vitest `HttpTestingController` tests.

---

## 13. Files Created and Modified

### Created
- `DAY-8-FINAL-PROJECT-REPORT.md`
- `SHOPEASE-PROJECT-DEMO-GUIDE.md`

### Modified
- **Backend**:
  - `ECommerce.API/Controllers/ProductsController.cs`
  - `ECommerce.Tests/Controllers/ProductsControllerTests.cs`
- **Frontend Services, App Shell & Styles**:
  - `Frontend/ecommerce-ui/src/app/app.scss`
  - `Frontend/ecommerce-ui/src/app/services/auth.ts`
  - `Frontend/ecommerce-ui/src/app/services/auth.spec.ts`
- **Frontend Components & Styles**:
  - `Frontend/ecommerce-ui/src/app/components/header/header.scss`
  - `Frontend/ecommerce-ui/src/app/components/navbar/navbar.scss`
  - `Frontend/ecommerce-ui/src/app/components/home/home.html`
  - `Frontend/ecommerce-ui/src/app/components/home/home.scss`
  - `Frontend/ecommerce-ui/src/app/components/login/login.ts`
  - `Frontend/ecommerce-ui/src/app/components/login/login.scss`
  - `Frontend/ecommerce-ui/src/app/components/login/login.spec.ts`
  - `Frontend/ecommerce-ui/src/app/components/register/register.ts`
  - `Frontend/ecommerce-ui/src/app/components/register/register.spec.ts`
  - `Frontend/ecommerce-ui/src/app/components/products/products.ts`
  - `Frontend/ecommerce-ui/src/app/components/products/products.html`
  - `Frontend/ecommerce-ui/src/app/components/products/products.scss`
  - `Frontend/ecommerce-ui/src/app/components/products/products.spec.ts`
  - `Frontend/ecommerce-ui/src/app/components/categories/categories.ts`
  - `Frontend/ecommerce-ui/src/app/components/categories/categories.html`
  - `Frontend/ecommerce-ui/src/app/components/categories/categories.scss`
  - `Frontend/ecommerce-ui/src/app/components/categories/categories.spec.ts`
  - `Frontend/ecommerce-ui/src/app/components/cart/cart.html`
  - `Frontend/ecommerce-ui/src/app/components/cart/cart.scss`
  - `Frontend/ecommerce-ui/src/app/components/cart/cart.spec.ts`
  - `Frontend/ecommerce-ui/src/app/components/checkout/checkout.ts`
  - `Frontend/ecommerce-ui/src/app/components/checkout/checkout.html`
  - `Frontend/ecommerce-ui/src/app/components/checkout/checkout.scss`
  - `Frontend/ecommerce-ui/src/app/components/checkout/checkout.spec.ts`
  - `Frontend/ecommerce-ui/src/app/components/orders/orders.ts`
  - `Frontend/ecommerce-ui/src/app/components/orders/orders.html`
  - `Frontend/ecommerce-ui/src/app/components/orders/orders.scss`
  - `Frontend/ecommerce-ui/src/app/components/admin-dashboard/admin-dashboard.scss`
  - `Frontend/ecommerce-ui/src/app/components/admin-inventory/admin-inventory.scss`
  - `Frontend/ecommerce-ui/src/app/components/admin-products/admin-products.scss`

---

## 14. Remaining Limitations

1. **Numeric Vitest Coverage Report**: Requires `npm install -D @vitest/coverage-v8` if numeric percentages are needed.
2. **Home Stylesheet Budget Warning**: `home.scss` is `4.36 kB` (`362 bytes` above Angular's default `4.00 kB` component style budget warning, well below the `8.00 kB` error threshold).
3. **Interactive Browser UI Walkthrough**: Run `dotnet run` (in `ECommerce.API`) and `npm start` (in `Frontend/ecommerce-ui`) for your live trainer demonstration in Chrome/Edge at `http://localhost:4200`.

---

## 15. GitHub Submission Instructions

Review the modified and untracked files with `git status` and ensure no `bin/`, `obj/`, `node_modules/`, `dist/`, `.env`, or credentials are included.

**Recommended commit message:**

`Complete Day 8: Final QA, Responsive UI and Project Verification`

**Exact Git commands (run only after confirming staged changes):**

```powershell
cd D:\ECommerceProject\ECommerce
git status
git add .
git diff --cached --stat
git diff --cached --check
git commit -m "Complete Day 8: Final QA, Responsive UI and Project Verification"
git fetch origin
git push origin main
git status
git log -1 --oneline
```
