
using ECommerce.API.Models;

namespace ECommerce.API.Repositories.Interfaces;

public interface IInventoryRepository
{
    // Get all inventory records
    Task<List<Inventory>> GetAllAsync();

    // Get inventory by its ID
    Task<Inventory?> GetByIdAsync(int inventoryId);

    // Get inventory for a particular product
    Task<Inventory?> GetByProductIdAsync(int productId);

    // Update inventory stock
    Task UpdateAsync(Inventory inventory);

    // Get products whose stock is at or below reorder level
    Task<List<Inventory>> GetLowStockAsync();

    // Get products that are out of stock
    Task<List<Inventory>> GetOutOfStockAsync();
}
