
using ECommerce.API.Models;

namespace ECommerce.API.Services.Interfaces;

public interface IInventoryService
{
    // Get all inventory records
    Task<List<Inventory>> GetAllAsync();

    // Get inventory by ID
    Task<Inventory?> GetByIdAsync(int inventoryId);

    // Get inventory for a product
    Task<Inventory?> GetByProductIdAsync(int productId);

    // Adjust product stock
    Task<bool> AdjustStockAsync(int productId, int quantity);

    // Get low-stock products
    Task<List<Inventory>> GetLowStockAsync();

    // Get out-of-stock products
    Task<List<Inventory>> GetOutOfStockAsync();
}
