# ShopEase E-Commerce — Day 6 Workflow Report

## 1. Day 6 Project Objective

Day 6 completes **Inventory Management** and **Admin Analytics** across the full ShopEase stack:

- Separating stock tracking from `Product.StockQuantity` into a dedicated `Inventory` table in SQL Server (`ECommerceCodeFirstDB`).
- Enforcing inventory stock checks during Cart and Order operations (including atomic SQL updates during checkout).
- Providing Admin-only backend APIs for Inventory management and Dashboard analytics.
- Building the Angular Admin Dashboard and Admin Inventory Management UI with Signals, route guards, JWT interceptor protection, and comprehensive unit tests.

---

## 2. Core Concepts Explained Simply

- **Repository Pattern**: A design pattern that separates database queries (EF Core `DbContext` calls) from business logic. For example, `InventoryRepository` talks directly to SQL Server via `ECommerceDbContext`, while `InventoryService` focuses on validation and stock rules.
- **Service Layer**: The middle layer between Controllers and Repositories where business rules live (e.g., `InventoryService.AdjustStockAsync` ensures restock quantity is `> 0`, and `DashboardService.GetSalesStatisticsAsync` ensures `days` is between `1` and `365`).
- **Dependency Injection (DI)**: Instead of classes creating their own dependencies with `new`, ASP.NET Core (`Program.cs`) and Angular (`@Injectable({ providedIn: 'root' })`) automatically supply registered services through constructors or `inject()`.
- **DTO (Data Transfer Object)**: A dedicated class or interface used only to transfer data over HTTP without exposing internal database entities directly (for example, `DashboardSummaryDto` and `SalesStatisticsDto`).
- **Angular Signals**: Reactive state containers (`signal(...)` and `computed(...)`) that notify Angular immediately when values change—critical in Angular 22 zoneless applications so the UI updates automatically after HTTP calls.
- **Observable and `subscribe`**: An `Observable` represents an asynchronous stream of future data (such as an Angular `HttpClient` HTTP response). Calling `.subscribe({ next, error })` starts the request and handles success or failure.
- **JWT Authorization**: When a user logs in, the API issues a signed JSON Web Token containing claims (`NameIdentifier`, `Name`, `Email`, `Role`). Angular's `authInterceptor` attaches `Authorization: Bearer <token>`, and `[Authorize(Roles = "Admin")]` on the backend restricts admin endpoints to users with the `Admin` role.
- **Unit Testing vs. Integration Testing**:
  - *Unit testing* tests one class or component in isolation using mocks (`Moq` in .NET, `HttpTestingController` / stub services in Vitest) without hitting a real database or network.
  - *Integration testing* verifies the real interaction across Angular (`http://localhost:4200`), the .NET Web API (`http://localhost:5126`), and SQL Server (`ECommerceCodeFirstDB`).
- **Inventory Stock Adjustment**: In ShopEase, `POST /api/Inventory/adjust/{productId}?quantity={quantity}` is a **restock (stock increase)** operation—it validates `quantity > 0`, adds `quantity` to `AvailableStock`, and updates `LastUpdated`. Stock *reduction* happens automatically and atomically inside `OrderRepository.CreateOrderAsync` during checkout.

---

## 3. Inventory Database Design

The `Inventories` table in SQL Server (`ECommerceCodeFirstDB`) stores live stock data per product:

| Column | SQL Type | Constraints / Default | Purpose |
|---|---|---|---|
| `InventoryId` | `int` (`IDENTITY(1,1)`) | Primary Key | Unique inventory record ID |
| `ProductId` | `int` | `NOT NULL`, Unique Index, FK -> `Products(ProductId)` (`ON DELETE CASCADE`) | Links 1-to-1 to a product |
| `AvailableStock` | `int` | `NOT NULL` | Current purchasable stock |
| `ReorderLevel` | `int` | `NOT NULL`, Default `5` | Threshold for low-stock alerts |
| `LastUpdated` | `datetime2` | `NOT NULL`, Default `SYSDATETIME()` | Timestamp of last stock update |

---

## 4. Inventory Model & Product One-to-One Relationship

- **Model**: `ECommerce.API/Models/Inventory.cs` defines `InventoryId`, `ProductId`, `AvailableStock`, `ReorderLevel` (default `5`), `LastUpdated` (default `DateTime.UtcNow`), and navigation property `Product? Product`.
- **Product Link**: `ECommerce.API/Models/Product.cs` includes `public Inventory? Inventory { get; set; }`.
- **Fluent API Configuration** (`ECommerce.API/Data/ECommerceDbContext.cs`):
  - `DbSet<Inventory> Inventories`
  - `entity.HasOne(i => i.Product).WithOne(p => p.Inventory).HasForeignKey<Inventory>(i => i.ProductId).IsRequired().OnDelete(DeleteBehavior.Cascade)`
  - `entity.HasIndex(i => i.ProductId).IsUnique()` enforces a strict one-to-one relationship (each product can have at most one inventory record).

---

## 5. Database Migration & Stock Data Migration

Migration file: `ECommerce.API/Migrations/20261211155916_AddInventory.cs`

1. **Creates `Inventories` table** with primary key `PK_Inventories` and cascade foreign key `FK_Inventories_Products_ProductId`.
2. **Migrates existing stock data** cleanly without losing current quantities:
   ```sql
   INSERT INTO Inventories (ProductId, AvailableStock, ReorderLevel, LastUpdated)
   SELECT ProductId, StockQuantity, 5, GETUTCDATE()
   FROM Products;
   ```
3. **Creates unique index** `IX_Inventories_ProductId` on `Inventories(ProductId)`.
4. **Rollback (`Down`)**: Drops `Inventories` if rolled back.

Also updated:
- `ProductService` (`AddAsync` / `UpdateAsync`) creates/updates `Product.Inventory` whenever a product is added or updated.
- `ProductRepository`, `CartRepository`, and `OrderRepository` `.Include(p => p.Inventory)` so stock validation always has current `AvailableStock`.
- `OrderRepository.CreateOrderAsync` wraps order creation, atomic `ExecuteUpdateAsync` inventory deduction (`WHERE ProductId == ... AND AvailableStock >= Quantity`), and cart clearing in a single database transaction.

---

## 6. Inventory Repository Architecture

`ECommerce.API/Repositories/Interfaces/IInventoryRepository.cs` and `ECommerce.API/Repositories/InventoryRepository.cs`:

- `GetAllAsync()` — returns all inventories with `.Include(i => i.Product)`.
- `GetByIdAsync(int inventoryId)` — finds a single inventory record by ID with `Product`.
- `GetByProductIdAsync(int productId)` — finds inventory for a specific product with `Product`.
- `UpdateAsync(Inventory inventory)` — persists stock updates via `_context.SaveChangesAsync()`.
- `GetLowStockAsync()` — filters `AvailableStock > 0 && AvailableStock <= ReorderLevel`.
- `GetOutOfStockAsync()` — filters `AvailableStock == 0`.

Registered in `Program.cs` with `AddScoped<IInventoryRepository, InventoryRepository>()`.

---

## 7. Inventory Service & Business Logic

`ECommerce.API/Services/Interfaces/IInventoryService.cs` and `ECommerce.API/Services/InventoryService.cs`:

- Delegates read queries (`GetAllAsync`, `GetByIdAsync`, `GetByProductIdAsync`, `GetLowStockAsync`, `GetOutOfStockAsync`) to `IInventoryRepository`.
- `AdjustStockAsync(int productId, int quantity)`:
  1. Rejects `quantity <= 0` (returns `false` before querying the database).
  2. Fetches inventory via `GetByProductIdAsync(productId)`; returns `false` if not found.
  3. Increases `inventory.AvailableStock += quantity` and refreshes `inventory.LastUpdated = DateTime.UtcNow`.
  4. Saves via `_repository.UpdateAsync(inventory)` and returns `true`.

Registered in `Program.cs` with `AddScoped<IInventoryService, InventoryService>()`.

---

## 8. Inventory Controller & API Endpoints

`ECommerce.API/Controllers/InventoryController.cs` is secured with `[Authorize(Roles = "Admin")]`:

| Method | Route | Description | Response |
|---|---|---|---|
| `GET` | `/api/Inventory` | Get all inventory records with products | `200 OK` (`List<Inventory>`) |
| `GET` | `/api/Inventory/{id}` | Get inventory by ID | `200 OK` or `404 Not Found` |
| `GET` | `/api/Inventory/product/{productId}` | Get inventory by product ID | `200 OK` or `404 Not Found` |
| `POST` | `/api/Inventory/adjust/{productId}?quantity={quantity}` | Increase available stock by `quantity` | `200 OK` (`"Stock adjusted successfully."`) or `400 Bad Request` |
| `GET` | `/api/Inventory/low-stock` | Get low-stock items | `200 OK` (`List<Inventory>`) |
| `GET` | `/api/Inventory/out-of-stock` | Get out-of-stock items | `200 OK` (`List<Inventory>`) |

Note: `Program.cs` configures `ReferenceHandler.IgnoreCycles` so `Inventory -> Product -> Inventory` navigation loops serialize safely as JSON without circular reference exceptions.

---

## 9. Dashboard DTOs, Repository, Service & API Implementation

### DTOs
- `ECommerce.API/DTOs/Dashboard/DashboardSummaryDto.cs`:
  - `TotalProducts`, `TotalOrders`, `TotalCustomers`, `TotalRevenue`, `LowStockProducts`, `OutOfStockProducts`
- `ECommerce.API/DTOs/Dashboard/SalesStatisticsDto.cs`:
  - `Date`, `TotalSales`, `TotalOrders`

### Summary Calculations (`DashboardRepository.GetSummaryAsync`)
- `TotalProducts`: `_context.Products.CountAsync()`
- `TotalOrders`: `_context.Orders.CountAsync()`
- `TotalCustomers`: `_context.Users.CountAsync(u => u.Role!.RoleName == "Customer")`
- `TotalRevenue`: Sum of `Order.TotalAmount` where `OrderStatus != "Cancelled"` (defaults to `0` if empty)
- `LowStockProducts`: Count of `Inventories` where `AvailableStock > 0 && AvailableStock <= ReorderLevel`
- `OutOfStockProducts`: Count of `Inventories` where `AvailableStock == 0`

### Sales Statistics Calculation (`DashboardRepository.GetSalesStatisticsAsync` & `DashboardService`)
- `DashboardService.GetSalesStatisticsAsync(int days)` validates `days >= 1 && days <= 365`, throwing `ArgumentException("Days must be between 1 and 365.")` otherwise.
- `DashboardRepository` filters orders from `DateTime.UtcNow.Date.AddDays(-(days - 1))` onward excluding `"Cancelled"`, groups by `OrderDate.Date`, sums `TotalAmount`, counts orders per day, and sorts chronologically.

### Controller (`DashboardController.cs`)
Secured with `[Authorize(Roles = "Admin")]`:
- `GET /api/Dashboard/summary`
- `GET /api/Dashboard/sales?days=7`

---

## 10. Angular Dashboard Component & API Integration

- `Frontend/ecommerce-ui/src/app/services/dashboard.ts` (`DashboardService`):
  - `getSummary()` -> `GET http://localhost:5126/api/Dashboard/summary`
  - `getSalesStatistics(days = 7)` -> `GET http://localhost:5126/api/Dashboard/sales?days=${days}`
- `Frontend/ecommerce-ui/src/app/components/admin-dashboard/admin-dashboard.ts` & `.html` & `.scss`:
  - Loads both summary and 7-day sales statistics in parallel via `forkJoin`.
  - Uses Angular Signals (`summary`, `salesStatistics`, `isLoading`, `errorMessage`, `selectedDays`).
  - Displays loading indicator and retryable error banner instead of misleading zero values.
  - Renders the six summary cards (`Total Products`, `Total Orders`, `Total Customers`, `Total Revenue`, `Low Stock Products`, `Out of Stock`), the Sales Statistics table, and a `Manage Inventory` navigation link to `/admin/inventory`.

---

## 11. Angular Inventory Service, Component & Signals State

### Service (`Frontend/ecommerce-ui/src/app/services/inventory.ts`)
`InventoryService` implements all 6 backend endpoints:
- `getInventory()`
- `getInventoryById(id)`
- `getInventoryByProductId(productId)`
- `adjustStock(productId, quantity)` — sends `POST` with query parameter `quantity` and `responseType: 'text'` to match `InventoryController`'s plain-text `Ok("Stock adjusted successfully.")` response.
- `getLowStock()`
- `getOutOfStock()`

### Component (`Frontend/ecommerce-ui/src/app/components/admin-inventory/`)
- **Signals**: `inventoryItems`, `selectedFilter`, `isLoading`, `errorMessage`, `restockSuccessMessage`, `restockErrorMessage`, `restockingProductId`, `restockQuantities`.
- **Computed signals**: `totalItems`, `totalAvailableStock`, `lowStockCount`, `outOfStockCount`, and `filteredInventory`.
- **Summary Cards**: Displays `Total Inventory Items`, `Total Available Stock`, `Low Stock Products`, and `Out of Stock Products` computed directly from loaded API data.
- **Inventory Table**: Displays `Product`, `Product ID`, `Available Stock`, `Reorder Level`, `Status` (`In Stock`, `Low Stock`, `Out of Stock`), `Last Updated`, and `Action` (quantity input + `Restock` button).
- **Filters**: `All Inventory`, `In Stock`, `Low Stock`, `Out of Stock`.
- **Navigation**: `← Back to Admin Dashboard` link back to `/admin`.

---

## 12. Stock Adjustment Workflow

1. Admin enters a positive whole number in the row's quantity input and clicks **Restock**.
2. `AdminInventory.restock()` blocks duplicate clicks if `restockingProductId() !== null` or `isLoading()` is true.
3. Validates `Number.isInteger(quantity) && quantity > 0`; rejects `0`, negatives, decimals, or blank values with a clear error message without sending an HTTP request.
4. Calls `inventoryService.adjustStock(productId, quantity)` (`POST /api/Inventory/adjust/{productId}?quantity={quantity}`) with `authInterceptor` attaching the Admin JWT Bearer token.
5. Backend `InventoryService.AdjustStockAsync` adds `quantity` to `AvailableStock`, updates `LastUpdated`, and saves to `ECommerceCodeFirstDB`.
6. Frontend displays success feedback (`Added <qty> unit(s) to <product>.`) and calls `loadInventory()` to refresh the table and summary cards.

---

## 13. Authentication & Admin Authorization

- **Login & Redirect** (`login.ts` & `auth.ts`): `Auth.login()` stores trimmed `authToken` and `userRole` in `localStorage` and emits `isLoggedIn$`. `Login.onSubmit()` redirects `Admin` users to `/admin` (or `returnUrl` if supplied) and `Customer` users to `/`.
- **JWT Validation & Interceptor** (`auth.ts` & `auth.interceptor.ts`): Rejects blank, `'null'`, `'undefined'`, and expired JWT tokens; attaches `Authorization: Bearer <token>` while preserving request headers; clears invalid auth state on protected `401` responses while propagating errors.
- **Route Guards** (`app.routes.ts`, `role-guard.ts`, `auth-guard.ts`):
  - `/admin` and `/admin/inventory` both require `canActivate: [roleGuard]` with `data: { role: 'Admin' }`.
  - Unauthenticated users redirect to `/login`; non-Admin users (e.g., `Customer`) redirect to `/`.
- **Backend Protection**: Both `InventoryController` and `DashboardController` enforce `[Authorize(Roles = "Admin")]`.

---

## 14. Backend Unit Testing (xUnit & Moq)

Run via: `dotnet test .\ECommerce.Tests\ECommerce.Tests.csproj`

- **`InventoryServiceTests.cs`** (8 tests): Verifies `GetAllAsync`, `GetByIdAsync`, `GetByProductIdAsync`, `AdjustStockAsync` (valid increase, `0`/`-5` rejection, missing inventory), `GetLowStockAsync`, and `GetOutOfStockAsync`.
- **`DashboardServiceTests.cs`** (6 tests): Verifies `GetSummaryAsync`, `GetSalesStatisticsAsync` for 7 and 30 days, and rejection of `0`, negative, and `> 365` days.
- **`CartServiceTests.cs` & `OrderServiceTests.cs`**: Updated product test fixtures to initialize `Product.Inventory` (`AvailableStock`) so all Cart and Order validation tests pass against Day 6 inventory checks.
- **Total Backend Result**: **57 passed, 0 failed, 0 skipped** (57 total).

---

## 15. Frontend Unit Testing (Vitest)

Run via: `npm test -- --watch=false` in `D:\ECommerceProject\ECommerce\Frontend\ecommerce-ui`

All HTTP calls are mocked using `HttpTestingController` (`provideHttpClientTesting()`) and service stubs—no live backend calls are made during unit tests:

- **`inventory.spec.ts`** (6 tests): All 6 `InventoryService` endpoints, URLs, query params, and text response handling.
- **`admin-inventory.spec.ts`** (7 tests): Loading state, summary calculations, table rendering, status classification, filters, empty state, API error + retry, invalid restock validation, duplicate submission prevention, restock success refresh, and restock failure error message.
- **`dashboard.spec.ts`** (2 tests) & **`admin-dashboard.spec.ts`** (2 tests): Dashboard endpoints, loading/error/retry states, actual data rendering, and `Manage Inventory` link.
- **`app.routes.spec.ts`** (3 tests): `/admin/inventory` access for `Admin`, redirect to `/` for `Customer`, redirect to `/login` for unauthenticated users.
- **Auth, Interceptor, Header, Cart & Existing Suites**: Verified token/role storage, expired JWT handling, Bearer header preservation, `401` safety, and all existing component/service tests.
- **Total Frontend Result**: **23 test files passed, 67 tests passed, 0 failed**.

---

## 16. Integration Between Angular, .NET API, and SQL Server

How the full stack connects when running locally:
1. Angular dev server runs on `http://localhost:4200`.
2. .NET 10 Web API runs on `http://localhost:5126` with CORS policy `"AngularPolicy"` allowing `http://localhost:4200`.
3. `ECommerceDbContext` connects to SQL Server `.\SQLEXPRESS` database `ECommerceCodeFirstDB` via `DefaultConnection` in `appsettings.json`.
4. Note: In this verification cycle, automated test suites executed against mocked/in-memory unit test doubles (`xUnit`/`Moq` on backend, `Vitest`/`HttpTestingController` on frontend) rather than a live running `localhost:5126` API + SQL Server end-to-end browser session.

---

## 17. Complete Request-to-Database Workflow (Example: Admin Restock)

1. Admin logs in at `/login` -> `POST /api/Auth/login` -> API verifies password hash and returns JWT with `Role = "Admin"`.
2. `Auth` saves `authToken` and `userRole` in `localStorage`; `Login` navigates to `/admin`.
3. Admin clicks **Manage Inventory** -> `roleGuard` verifies `isLoggedIn()` and `Admin` role -> activates `/admin/inventory` (`AdminInventory`).
4. `AdminInventory.ngOnInit()` calls `inventoryService.getInventory()`.
5. `authInterceptor` attaches `Authorization: Bearer <token>` -> `InventoryController.GetAll()` passes `[Authorize(Roles = "Admin")]` -> `InventoryService.GetAllAsync()` -> `InventoryRepository.GetAllAsync()` queries `Inventories` joined with `Products` in `ECommerceCodeFirstDB`.
6. Admin enters `10` and clicks **Restock** -> `AdminInventory` validates positive integer -> `POST /api/Inventory/adjust/{productId}?quantity=10` -> `InventoryService.AdjustStockAsync` updates `AvailableStock` and `LastUpdated` in SQL Server -> `AdminInventory` refreshes the list and updates summary cards.

---

## 18. Important Day 6 Files Created or Modified

### Backend (`ECommerce.API` & `ECommerce.Tests`)
- Models & Data: `Models/Inventory.cs`, `Models/Product.cs`, `Data/ECommerceDbContext.cs`, `Migrations/20261211155916_AddInventory.cs`, `Migrations/ECommerceDbContextModelSnapshot.cs`
- Repositories: `Repositories/Interfaces/IInventoryRepository.cs`, `Repositories/InventoryRepository.cs`, `Repositories/Interfaces/IDashboardRepository.cs`, `Repositories/DashboardRepository.cs`, `Repositories/ProductRepository.cs`, `Repositories/CartRepository.cs`, `Repositories/OrderRepository.cs`
- Services & DTOs: `Services/Interfaces/IInventoryService.cs`, `Services/InventoryService.cs`, `Services/Interfaces/IDashboardService.cs`, `Services/DashboardService.cs`, `Services/ProductService.cs`, `Services/CartService.cs`, `Services/OrderService.cs`, `DTOs/Dashboard/DashboardSummaryDto.cs`, `DTOs/Dashboard/SalesStatisticsDto.cs`
- Controllers & Startup: `Controllers/InventoryController.cs`, `Controllers/DashboardController.cs`, `Program.cs`
- Tests: `ECommerce.Tests/Service/InventoryServiceTests.cs`, `ECommerce.Tests/Service/DashboardServiceTests.cs`, `ECommerce.Tests/Service/CartServiceTests.cs`, `ECommerce.Tests/Service/OrderServiceTests.cs`

### Frontend (`Frontend/ecommerce-ui`)
- Services: `src/app/services/inventory.ts`, `src/app/services/dashboard.ts`, `src/app/services/auth.ts`, `src/app/services/product.ts`
- Guards & Interceptors: `src/app/guards/role-guard.ts`, `src/app/interceptors/auth.interceptor.ts`
- Routing: `src/app/app.routes.ts`
- Components: `src/app/components/admin-inventory/admin-inventory.{ts,html,scss}`, `src/app/components/admin-dashboard/admin-dashboard.{ts,html,scss}`, `src/app/components/login/login.ts`, `src/app/components/header/header.ts`, `src/app/components/products/products.html`
- Tests: `src/app/services/inventory.spec.ts`, `src/app/services/dashboard.spec.ts`, `src/app/services/auth.spec.ts`, `src/app/services/cart.spec.ts`, `src/app/interceptors/auth.interceptor.spec.ts`, `src/app/guards/auth-guard.spec.ts`, `src/app/guards/role-guard.spec.ts`, `src/app/app.routes.spec.ts`, `src/app/components/admin-inventory/admin-inventory.spec.ts`, `src/app/components/admin-dashboard/admin-dashboard.spec.ts`, `src/app/components/header/header.spec.ts`, `src/app/components/login/login.spec.ts`, `src/app/components/products/products.spec.ts`

---

## 19. Commands Used to Run & Test the Project

```powershell
# Backend tests (from D:\ECommerceProject\ECommerce)
dotnet test .\ECommerce.Tests\ECommerce.Tests.csproj

# Frontend unit tests (from D:\ECommerceProject\ECommerce\Frontend\ecommerce-ui)
npm test -- --watch=false

# Frontend production build (from D:\ECommerceProject\ECommerce\Frontend\ecommerce-ui)
npx ng build
```

---

## 20. Test & Build Results

- **Backend tests (`dotnet test .\ECommerce.Tests\ECommerce.Tests.csproj`)**: **57 passed, 0 failed, 0 skipped** (57 total).
- **Frontend tests (`npm test -- --watch=false`)**: **23 test files passed, 67 tests passed, 0 failed**.
- **Frontend production build (`npx ng build`)**: **Succeeded** (`Application bundle generation complete`, output in `Frontend/ecommerce-ui/dist/ecommerce-ui`). One pre-existing component style budget warning remains on `src/app/components/home/home.scss` (`4.57 kB` vs `4.00 kB` budget).

---

## 21. Day 6 Completion Status

**Complete.** Backend Inventory and Dashboard APIs, EF Core migration, Admin Angular Dashboard, Admin Inventory Management UI, role-protected routing, unit tests, production build, and documentation are all completed and verified.
