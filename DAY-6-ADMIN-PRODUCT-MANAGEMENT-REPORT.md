# ShopEase — Day 6 Admin Product Management Report

## 1. Files Created and Modified

### Backend (`ECommerce.API` & `ECommerce.Tests`)
- **Modified**:
  - `ECommerce.API/Services/ProductService.cs` — Updated `UpdateAsync` to synchronize `existingProduct.StockQuantity = product.StockQuantity` alongside `existingProduct.Inventory.AvailableStock` (updating `LastUpdated` only when stock actually changes).
  - `ECommerce.API/Repositories/ProductRepository.cs` — Updated `DeleteAsync` to catch `DbUpdateException` (such as foreign key restrictions from `OrderItems` or `CartItems`) and throw a descriptive `InvalidOperationException`.
  - `ECommerce.API/Controllers/ProductsController.cs` — Updated `GetAll()` to return only active (`IsActive == true`) products to non-Admin callers while returning all products to `Admin` callers, and updated `Delete(int id)` to return `409 Conflict` when `InvalidOperationException` is thrown for referenced products.
  - `ECommerce.Tests/Service/ProductServiceTests.cs` — Added unit tests for `Inventory` creation during `AddAsync` and stock/inventory synchronization during `UpdateAsync`.
- **Created**:
  - `ECommerce.Tests/Controllers/ProductsControllerTests.cs` — Added controller unit tests covering active-product filtering for non-Admins, full list visibility for Admins, `[Authorize(Roles = "Admin")]` attribute verification on `Create`/`Update`/`Delete`, and `409 Conflict` handling on referenced product deletion.

### Frontend (`Frontend/ecommerce-ui`)
- **Created**:
  - `src/app/components/admin-products/admin-products.ts` — Standalone signal-driven `AdminProducts` component supporting product listing, add/edit forms with validation, category dropdown population, activate/deactivate toggling, delete confirmation + `409` handling, loading/empty/error states, and duplicate submission prevention.
  - `src/app/components/admin-products/admin-products.html` — Responsive template with navigation links (`← Back to Dashboard`, `Manage Inventory`), Add/Edit reactive form, and full product management table.
  - `src/app/components/admin-products/admin-products.scss` — Responsive styling consistent with the Admin Dashboard and Inventory pages.
  - `src/app/components/admin-products/admin-products.spec.ts` — 6 Vitest unit tests using `HttpTestingController`.
- **Modified**:
  - `src/app/services/product.ts` — Extended the `Product` interface with `stockQuantity?: number`, `categoryId?: number | null`, `category?: Category | null`, and optional `inventory?: Inventory | null`.
  - `src/app/services/product.spec.ts` — Expanded from 1 to 5 tests covering `getProducts`, `getProductById`, `addProduct`, `updateProduct`, and `deleteProduct`.
  - `src/app/components/products/products.ts` & `src/app/components/products/products.spec.ts` — Filtered customer storefront products to `product.isActive` and added a test verifying inactive products are hidden from customers.
  - `src/app/app.routes.ts` & `src/app/app.routes.spec.ts` — Added the `/admin/products` route guarded by `roleGuard` (`data: { role: 'Admin' }`) and route protection tests for Admin, Customer, and unauthenticated users.
  - `src/app/components/admin-dashboard/admin-dashboard.html`, `admin-dashboard.scss`, and `admin-dashboard.spec.ts` — Added the **Manage Products** link (`/admin/products`) beside **Manage Inventory** (`/admin/inventory`) and verified it in tests.

---

## 2. Product Creation Workflow (Angular to SQL Server)

1. Admin opens `/admin/products` (`AdminProducts`). `ngOnInit()` calls `ProductService.getProducts()` (`GET /api/Products`) and `CategoryService.getCategories()` (`GET /api/Categories`) to populate the table and Category dropdown.
2. Admin fills out `Product Name`, `Category`, `Price (> 0)`, `Initial Stock Quantity (>= 0)`, `Image URL`, `Description`, and `Active` status, then submits the form.
3. `AdminProducts.onSubmit()` validates the reactive form and numeric rules (non-empty name, `price > 0`, whole integer `stockQuantity >= 0`), prevents duplicate clicks via `isSubmitting()`, and calls `ProductService.addProduct(payload)` (`POST /api/Products`).
4. `authInterceptor` attaches `Authorization: Bearer <token>`.
5. `ProductsController.Create` (`[Authorize(Roles = "Admin")]`) calls `ProductService.AddAsync(product)`:
   - Validates `ProductName`, `Price > 0`, `StockQuantity >= 0`, and verifies `CategoryId` exists via `ICategoryRepository.GetByIdAsync` if provided.
   - Initializes `product.Inventory = new Inventory { AvailableStock = product.StockQuantity, ReorderLevel = 5, LastUpdated = DateTime.UtcNow }`.
   - Calls `ProductRepository.AddAsync(product)` -> EF Core inserts both the `Products` row and the linked `Inventories` row in SQL Server (`ECommerceCodeFirstDB`).
6. On `200 OK`, `AdminProducts` resets the form, shows `"Product added successfully."`, and reloads the product list.

---

## 3. How Product and Inventory Records Are Connected

- **Database Schema (`ECommerceDbContext.cs`)**: `Product` and `Inventory` share a strict **one-to-one** relationship via `Inventory.ProductId` (`FK_Inventories_Products_ProductId` with `OnDelete(DeleteBehavior.Cascade)` and a unique index `IX_Inventories_ProductId`).
- **Creation**: `ProductService.AddAsync` creates an `Inventory` record whose `AvailableStock` equals the product's initial `StockQuantity`.
- **Updating**: `ProductService.UpdateAsync` updates both `existingProduct.StockQuantity` and `existingProduct.Inventory.AvailableStock`. In `AdminProducts`, editing a product or toggling `Active`/`Inactive` pre-fills `stockQuantity` from `product.inventory?.availableStock ?? product.stockQuantity ?? 0` so editing prices, descriptions, images, or availability never resets current stock.
- **Queries**: `ProductRepository.GetAllAsync()` and `GetByIdAsync()` eager-load both `.Include(p => p.Category)` and `.Include(p => p.Inventory)`.

---

## 4. How Admin Authorization Works

- **Frontend Routing (`app.routes.ts` & `role-guard.ts`)**: `/admin`, `/admin/inventory`, and `/admin/products` all use `canActivate: [roleGuard]` with `data: { role: 'Admin' }`. Unauthenticated users redirect to `/login`; `Customer` users redirect to `/`.
- **Frontend HTTP (`auth.interceptor.ts`)**: Attaches `Authorization: Bearer <token>` on outgoing requests when a valid, non-expired JWT is present.
- **Backend Enforcement (`ProductsController.cs`)**: `Create`, `Update`, and `Delete` are decorated with `[Authorize(Roles = "Admin")]`, so unauthorized requests are rejected by ASP.NET Core with `401 Unauthorized` (no/invalid token) or `403 Forbidden` (non-Admin role), regardless of frontend checks.

---

## 5. How Customers See Newly Added Products

- When an Admin creates an **Active** product (`IsActive = true`) with `Initial Stock > 0`, it is immediately persisted with its `Inventory` record in `ECommerceCodeFirstDB`.
- When customers visit `/products`, `Products` calls `GET /api/Products`.
- `ProductsController.GetAll()` filters out inactive products for non-Admin users (`!User.IsInRole("Admin")`), and the `Products` component additionally filters `data.filter(product => product.isActive)` so only active products appear on the customer storefront, with `Add to Cart` enabled whenever `product.inventory?.availableStock > 0`.

---

## 6. How Editing and Deleting Work

- **Editing**: Clicking **Edit** loads the product's current fields (including `availableStock` from `Inventory` and `categoryId`) into the form and switches submit mode to `Update Product` (`PUT /api/Products/{id}`). Admins can also click **Activate** / **Deactivate** directly from the table row, which calls `PUT /api/Products/{id}` with toggled `isActive` while preserving all other fields and current stock.
- **Deleting**: Clicking **Delete** prompts `window.confirm(...)`. If confirmed, `ProductService.deleteProduct(id)` sends `DELETE /api/Products/{id}`.
  - If the product is not referenced by `OrderItems` or `CartItems`, EF Core deletes it (and cascades to its `Inventory` record).
  - If the product IS referenced (`DeleteBehavior.Restrict` in `ECommerceDbContext`), `ProductRepository.DeleteAsync` catches `DbUpdateException`, `ProductsController.Delete` returns `409 Conflict`, and `AdminProducts` displays a clear message advising that the product cannot be deleted because it is referenced by existing orders or cart items.

---

## 7. Tests Executed and Actual Results

### Backend (`ECommerce.Tests`)
- `dotnet test .\ECommerce.Tests\ECommerce.Tests.csproj` (default `Debug` configuration): Failed to copy `ECommerce.API.exe` (`MSB3027`/`MSB3021`) because the user's running `ECommerce.API` process (PID `31068`) currently holds a file lock on `ECommerce.API\bin\Debug\net10.0\ECommerce.API.exe`.
- `dotnet test .\ECommerce.Tests\ECommerce.Tests.csproj -c Release`: **Passed — Total: 69, Passed: 69, Failed: 0, Skipped: 0** (includes the new `ProductServiceTests` and `ProductsControllerTests`).

### Frontend (`Frontend/ecommerce-ui`)
- `npm test -- --watch=false`: **Passed — Test Files: 24 passed (24), Tests: 80 passed (80), Failed: 0** (using `HttpTestingController` and router/service mocks; no real backend calls).
- `npx ng build`: **Succeeded** (`Application bundle generation complete. [13.804 seconds]`, output in `Frontend/ecommerce-ui/dist/ecommerce-ui`).

---

## 8. Known Limitations

1. **Running API Process Lock**: Because `ECommerce.API` (PID `31068`) was running during verification, restart that backend process before running the live app or `dotnet test` in `Debug` configuration so the updated `ProductService`, `ProductRepository`, and `ProductsController` changes take effect.
2. **Stock Column Sync During Orders/Restocks**: `Product.StockQuantity` and `Inventory.AvailableStock` are synchronized during Product Create and Update (`ProductService`). Order checkout (`OrderRepository`) and Inventory restocking (`InventoryService`) update `Inventory.AvailableStock` directly, so `Inventory.AvailableStock` remains the authoritative live stock field displayed in the UI (`product.inventory?.availableStock ?? product.stockQuantity ?? 0`).
3. **Angular Style Budget Warning**: `ng build` emits 1 pre-existing component style budget warning on `src/app/components/home/home.scss` (`4.57 kB` vs `4.00 kB` budget).
4. **Live End-to-End Verification**: Automated tests used mocked unit/component test doubles; live browser + API + SQL Server verification should be performed after restarting the API.
