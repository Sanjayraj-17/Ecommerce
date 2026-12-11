
using ECommerce.API.Data;
using ECommerce.API.Models;
using Microsoft.EntityFrameworkCore;
using ECommerce.API.Repositories.Interfaces;

namespace ECommerce.API.Repositories;

public class OrderRepository : IOrderRepository
{
    private readonly ECommerceDbContext _context;

    public OrderRepository(ECommerceDbContext context)
    {
        _context = context;
    }

    // Get all orders belonging to a user
    public async Task<List<Order>> GetOrdersByUserIdAsync(int userId)
    {
        return await _context.Orders
            .Include(o => o.OrderItems)
                .ThenInclude(oi => oi.Product)
            .Include(o => o.Payment)
            .Where(o => o.UserId == userId)
            .OrderByDescending(o => o.OrderDate)
            .ToListAsync();
    }

    // Get one order by its ID
    public async Task<Order?> GetByIdAsync(int orderId)
    {
        return await _context.Orders
            .Include(o => o.OrderItems)
                .ThenInclude(oi => oi.Product)
            .Include(o => o.Payment)
            .FirstOrDefaultAsync(o => o.OrderId == orderId);
    }

    // Create order, reduce inventory and clear cart
    // All database changes happen in one transaction
    public async Task CreateOrderAsync(Order order, Cart cart)
    {
        await using var transaction =
            await _context.Database.BeginTransactionAsync();

        try
        {
            // 1. Add the order and its related items and payment
            await _context.Orders.AddAsync(order);

            // 2. Reduce inventory for each cart item
            foreach (var cartItem in cart.CartItems)
            {
                if (cartItem.Product == null)
                {
                    throw new InvalidOperationException(
                        "Product information is missing.");
                }

                if (cartItem.Product.Inventory == null)
                {
                    throw new InvalidOperationException(
                        $"Inventory not found for {cartItem.Product.ProductName}.");
                }

                // Atomically reduce stock only when enough is available
                int affectedRows = await _context.Inventories
                    .Where(i =>
                        i.ProductId == cartItem.ProductId &&
                        i.AvailableStock >= cartItem.Quantity)
                    .ExecuteUpdateAsync(setters => setters
                        .SetProperty(
                            i => i.AvailableStock,
                            i => i.AvailableStock - cartItem.Quantity)
                        .SetProperty(
                            i => i.LastUpdated,
                            DateTime.UtcNow));

                // If no row was updated, stock is insufficient
                if (affectedRows == 0)
                {
                    throw new InvalidOperationException(
                        $"Insufficient stock for {cartItem.Product.ProductName}.");
                }
            }

            // 3. Clear the customer's cart
            _context.CartItems.RemoveRange(cart.CartItems);

            // 4. Save order and cart changes
            await _context.SaveChangesAsync();

            // 5. Confirm transaction
            await transaction.CommitAsync();
        }
        catch
        {
            // Undo all database changes if anything fails
            await transaction.RollbackAsync();
            throw;
        }
    }
}
