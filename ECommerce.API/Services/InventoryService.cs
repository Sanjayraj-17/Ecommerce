
using ECommerce.API.Models;
using ECommerce.API.Repositories.Interfaces;
using ECommerce.API.Services.Interfaces;

namespace ECommerce.API.Services;

public class InventoryService : IInventoryService
{
    private readonly IInventoryRepository _repository;

    public InventoryService(IInventoryRepository repository)
    {
        _repository = repository;
    }

    // Get all inventory records
    public async Task<List<Inventory>> GetAllAsync()
    {
        return await _repository.GetAllAsync();
    }

    // Get inventory by ID
    public async Task<Inventory?> GetByIdAsync(int inventoryId)
    {
        return await _repository.GetByIdAsync(inventoryId);
    }

    // Get inventory for a particular product
    public async Task<Inventory?> GetByProductIdAsync(int productId)
    {
        return await _repository.GetByProductIdAsync(productId);
    }

    // Adjust product stock
    public async Task<bool> AdjustStockAsync(int productId, int quantity)
    {
        // Quantity must be greater than zero
        if (quantity <= 0)
        {
            return false;
        }

        // Find inventory for the product
        var inventory = await _repository.GetByProductIdAsync(productId);

        if (inventory == null)
        {
            return false;
        }

        // Increase available stock
        inventory.AvailableStock += quantity;

        // Update last modified time
        inventory.LastUpdated = DateTime.UtcNow;

        await _repository.UpdateAsync(inventory);

        return true;
    }

    // Get low-stock products
    public async Task<List<Inventory>> GetLowStockAsync()
    {
        return await _repository.GetLowStockAsync();
    }

    // Get out-of-stock products
    public async Task<List<Inventory>> GetOutOfStockAsync()
    {
        return await _repository.GetOutOfStockAsync();
    }
}
