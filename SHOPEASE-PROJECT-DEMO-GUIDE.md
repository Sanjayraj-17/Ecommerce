# ShopEase — Project Demonstration Guide

## 1. Project Introduction

**ShopEase** (`ECommerceManagementSystem`) is a full-stack e-commerce web application built over 8 days. It allows customers to browse active products, filter by category or search term, manage their shopping cart, place Cash on Delivery orders, and track order history, while giving administrators a role-protected management portal for dashboard analytics, product CRUD, category management, and inventory restocking.

---

## 2. Technologies Used

- **Frontend:** Angular (standalone components, Angular Signals, Reactive & Template-driven Forms, RxJS, Angular Router, lazy-loaded feature routes)
- **Backend:** ASP.NET Core Web API (`.NET 10`), Swagger/OpenAPI
- **Database & ORM:** SQL Server (`.\SQLEXPRESS`, database `ECommerceCodeFirstDB`) with Entity Framework Core (Code-First Migrations)
- **Authentication & Security:** JWT Bearer authentication, ASP.NET Core `PasswordHasher<User>`, role-based `[Authorize]` / `[Authorize(Roles = "Admin")]` policies, Angular `authGuard` / `roleGuard`, and HTTP interceptors
- **Testing:** `xUnit` + `Moq` (backend), `Vitest` + `HttpTestingController` (frontend)

---

## 3. Architecture Explanation

ShopEase follows a clean layered full-stack architecture:

1. **Presentation Layer (Angular)**: Standalone components use Angular Signals (`signal`, `computed`) and observables for UI state, validation, loading indicators, and user feedback.
2. **Frontend Service & Interceptor Layer**:
   - Services (`Auth`, `ProductService`, `CategoryService`, `CartService`, `OrderService`, `InventoryService`, `DashboardService`) share `API_BASE_URL` (`http://localhost:5126/api`).
   - `authInterceptor` attaches `Authorization: Bearer <token>` and handles `401` session expiration.
   - `errorInterceptor` deduplicates console error logging and preserves safe user error handling via `getFriendlyErrorMessage()`.
3. **API Controller Layer (`.NET 10`)**: RESTful controllers (`AuthController`, `ProductsController`, `CategoriesController`, `CartController`, `OrderController`, `InventoryController`, `DashboardController`) handle routing, DTO model validation, status codes, and role authorization.
4. **Business Service Layer**: Services enforce domain rules (duplicate email/category checks, stock validation, non-negative prices/stock, atomic checkout validation, positive restock rules).
5. **Repository & Data Layer**: Repositories encapsulate Entity Framework Core queries and transactions against `ECommerceDbContext` and SQL Server.

---

## 4. Database Overview

`ECommerceDbContext` manages 10 core tables in SQL Server (`ECommerceCodeFirstDB`):

- **Roles**: Stores role definitions (`Admin`, `Customer`).
- **Users**: Stores `FullName`, unique `Email`, salted `PasswordHash`, `RoleId`, `IsActive`, `CreatedAt`.
- **Categories**: Unique `CategoryName` and optional `Description`.
- **Products**: Stores `ProductName`, `Description`, `Price` (`decimal(18,2)`), `StockQuantity`, optional `CategoryId` (nullable with `SetNull` on category delete), `ImageUrl`, `IsActive`, `CreatedAt`.
- **Inventories**: One-to-one with `Products` (`ProductId` unique FK), storing `AvailableStock`, `ReorderLevel` (default `5`), and `LastUpdated`.
- **Carts & CartItems**: One cart per user (`UserId`), with unique `(CartId, ProductId)` index on `CartItems` so duplicate additions increment quantity cleanly.
- **Orders & OrderItems**: Stores order header (`UserId`, `OrderDate`, `TotalAmount`, `OrderStatus`, `ShippingAddress`) and line items (`ProductId`, `Quantity`, `UnitPrice` captured at purchase time).
- **Payments**: One-to-one with `Orders`, storing `PaymentMethod` (`CashOnDelivery`), `Amount`, `PaymentStatus`, `CreatedAt`.

---

## 5. Main Features

- **Customer Storefront**: Home showcase, active product catalog with dynamic images and fallback icons, search and category filtering, shopping cart quantity controls, Cash on Delivery checkout, and order history.
- **Admin Portal (`/admin`)**:
  - **Admin Dashboard (`/admin`)**: Real-time summary cards (`Total Products`, `Total Orders`, `Total Customers`, `Total Revenue`, `Low Stock Products`, `Out of Stock`) and 7-day sales statistics table.
  - **Product Management (`/admin/products`)**: Full CRUD with category dropdown, image preview/fallback, Active/Inactive visibility toggle, and referenced-product delete protection.
  - **Inventory Management (`/admin/inventory`)**: Stock summary cards, status filters (`All Inventory`, `In Stock`, `Low Stock`, `Out of Stock`), and inline positive-quantity restocking.
  - **Category Management (`/categories`)**: Admin-only Add, Edit, and Delete forms, hidden automatically for Customers.

---

## 6. Customer Demonstration Sequence

1. Start Backend (`dotnet run` in `ECommerce.API`) and Frontend (`npm start` in `Frontend/ecommerce-ui`).
2. Open `http://localhost:4200` and show the **Home** page and click **Shop Now** (navigates to `/products`).
3. Click **Login** -> **Create Account** (`/register`) and register a new Customer (explain `Customer` role assignment and hashed password).
4. Verify the header shows **My Orders**, **Logout**, and **Cart (0)**, while the navbar hides **Admin Dashboard**.
5. Visit **Categories** (`/categories`): point out that Customers can view categories and click **Browse Products →**, but Add/Edit/Delete controls are hidden.
6. Use the header **Search** bar (e.g., `"Mouse"`) to filter products on `/products`, then clear the filter.
7. Click **Add to Cart** on an active product; verify the header cart counter updates immediately.
8. Open **Cart** (`/cart`), increment/decrement item quantity (note `-` disables at quantity `1`), and test removing an item or updating quantity.
9. Click **Proceed to Checkout** (`/checkout`), enter a valid delivery address (`>= 10` characters), confirm **Cash on Delivery**, and click **Place Order**.
10. Observe automatic redirect to **My Orders** (`/orders`), **Cart (0)** reset in the header, and the new order showing `Pending` status and snapshot item pricing.
11. Return to **Products** (`/products`) to confirm available stock decreased automatically, then click **Logout**.

---

## 7. Admin Demonstration Sequence

1. Log in using your **Admin** account at `/login`.
2. Show automatic redirect to `/admin` (**Admin Dashboard**) and **Admin Dashboard** link appearing in the navbar.
3. Review the 6 KPI summary cards and the **Sales Statistics** table populated from `/api/Dashboard/summary` and `/api/Dashboard/sales?days=7`.
4. Click **Manage Products** (`/admin/products`):
   - Add a new product with category, price, initial stock, image URL, and Active status.
   - Edit an existing product (update price or image URL without accidentally zeroing stock).
   - Click **Deactivate** on a product and confirm it disappears from `/products` (customer view) while remaining visible to Admin; then re-activate it.
   - Try deleting an order-referenced product (if applicable) to show `409 Conflict` data-integrity handling.
5. Visit **Categories** (`/categories`) as Admin to show Add/Edit/Delete forms now visible.
6. Click **Manage Inventory** (`/admin/inventory`):
   - Filter by **In Stock**, **Low Stock**, and **Out of Stock**.
   - Enter a positive whole quantity for a low-stock product and click **Restock**; confirm stock and status update immediately.
7. Return to **Admin Dashboard** (`/admin`) to view updated statistics, then **Logout**.

---

## 8. Authentication and Authorization Explanation

- **Login & Registration (`AuthController` + `AuthService`)**: Passwords are never stored in plain text; `PasswordHasher<User>` hashes passwords before saving. Successful authentication issues an HMAC-SHA256 JWT containing `NameIdentifier`, `Name`, `Email`, and `Role` claims.
- **Frontend Token Handling (`Auth` + `authInterceptor`)**: Tokens and roles are stored in `localStorage`. On every API call, `authInterceptor` attaches `Authorization: Bearer <token>` and logs out automatically if an expired token is detected or a protected API returns `401 Unauthorized`.
- **Route Protection (`authGuard` & `roleGuard`)**: Unauthenticated users trying `/cart`, `/checkout`, `/orders`, `/categories`, or `/admin*` are redirected to `/login`; authenticated `Customer` users trying `/admin`, `/admin/products`, or `/admin/inventory` are redirected to `/`.
- **Backend Enforcement (`[Authorize(Roles = "Admin")]`)**: Even if someone calls the API directly via Postman or curl with a Customer JWT, `Products` mutations, `Categories` mutations, `InventoryController`, and `DashboardController` return `403 Forbidden`.

---

## 9. Inventory and Checkout Explanation

- **Product–Inventory Relationship**: Every `Product` has a corresponding `Inventory` record created automatically in `ProductService.AddAsync()` with `AvailableStock = product.StockQuantity` and `ReorderLevel = 5`.
- **Atomic Checkout Transaction (`OrderRepository.CreateOrderAsync`)**:
  1. Validates Cash on Delivery payment method, non-empty cart, active products, and sufficient `Inventory.AvailableStock`.
  2. Begins an EF Core database transaction.
  3. Inserts the `Order`, `OrderItems` (with `UnitPrice` snapshot), and `Payment` record.
  4. Executes an atomic SQL update (`WHERE ProductId = ... AND AvailableStock >= Quantity`) to deduct stock safely against concurrent orders; if `affectedRows == 0`, rolls back the transaction.
  5. Removes all `CartItems` for that cart and commits the transaction.
- **Restocking (`InventoryService.AdjustStockAsync`)**: Accepts only strictly positive whole quantities (`quantity > 0`) to add stock safely and updates `LastUpdated`.

---

## 10. Possible Trainer Questions & Simple Answers

1. **Q: Why did you create a separate `Inventories` table instead of relying only on `Product.StockQuantity`?**
   - **A:** Separating `Inventory` supports dedicated stock metadata like `ReorderLevel` and `LastUpdated`, low-stock/out-of-stock queries, atomic `ExecuteUpdateAsync` stock deductions during checkout, and clean Admin restock tracking without overloading product catalog edits.
2. **Q: Why is hiding the Admin link or Category buttons in Angular not enough for security?**
   - **A:** Hiding UI elements only improves UX; a user could still navigate manually or call the API with a Customer token. Therefore, we also enforce `roleGuard` on Angular routes AND `[Authorize(Roles = "Admin")]` on `.NET` controllers so unauthorized requests return `403 Forbidden`.
3. **Q: How do you prevent overselling if two customers buy the last item at the same time?**
   - **A:** In `OrderRepository.CreateOrderAsync`, stock is deducted inside a database transaction using `ExecuteUpdateAsync` with `i.AvailableStock >= cartItem.Quantity`. If `affectedRows == 0`, the transaction rolls back and throws `"Insufficient stock"`.
4. **Q: Why do unit tests use `HttpTestingController` and `Moq` instead of calling SQL Server directly?**
   - **A:** Unit tests isolate business logic, HTTP request/response formatting, and UI state cleanly, run in seconds, and stay deterministic without modifying production/development database records. We also pair them with live API verification against `ECommerceCodeFirstDB`.
5. **Q: How does Angular handle API errors consistently without showing stack traces?**
   - **A:** `errorInterceptor` deduplicates repeated console errors, `authInterceptor` handles invalid `401` sessions, and `getFriendlyErrorMessage()` translates HTTP `0`, `400`, `401`, `403`, `404`, `409`, and `500+` into safe user-friendly alerts while stripping raw HTML or `Exception` strings.
6. **Q: What happens if an admin tries to delete a product that a customer already ordered?**
   - **A:** `Orders`/`OrderItems` and `CartItems` use `DeleteBehavior.Restrict`, so SQL Server preserves order history. `ProductRepository.DeleteAsync` catches `DbUpdateException` and returns `409 Conflict` with a clear explanation instead of crashing.
