
using ECommerce.API.Data;
using ECommerce.API.Models;
using ECommerce.API.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace ECommerce.API.Repositories;

public class InventoryRepository : IInventoryRepository
{
    private readonly ECommerceDbContext _context;

    public InventoryRepository(ECommerceDbContext context)
    {
        _context = context;
    }

    // Get all inventory records
    public async Task<List<Inventory>> GetAllAsync()
    {
        return await _context.Inventories
            .Include(i => i.Product)
            .ToListAsync();
    }

    // Get inventory by its ID
    public async Task<Inventory?> GetByIdAsync(int inventoryId)
    {
        return await _context.Inventories
            .Include(i => i.Product)
            .FirstOrDefaultAsync(i => i.InventoryId == inventoryId);
    }

    // Get inventory for a particular product
    public async Task<Inventory?> GetByProductIdAsync(int productId)
    {
        return await _context.Inventories
            .Include(i => i.Product)
            .FirstOrDefaultAsync(i => i.ProductId == productId);
    }

    // Update inventory stock
    public async Task UpdateAsync(Inventory inventory)
    {
        _context.Inventories.Update(inventory);
        await _context.SaveChangesAsync();
    }

    // Get products whose stock is at or below reorder level
    public async Task<List<Inventory>> GetLowStockAsync()
    {
        return await _context.Inventories
            .Include(i => i.Product)
            .Where(i => i.AvailableStock > 0 &&
                        i.AvailableStock <= i.ReorderLevel)
            .ToListAsync();
    }

    // Get products that are out of stock
    public async Task<List<Inventory>> GetOutOfStockAsync()
    {
        return await _context.Inventories
            .Include(i => i.Product)
            .Where(i => i.AvailableStock == 0)
            .ToListAsync();
    }
}
