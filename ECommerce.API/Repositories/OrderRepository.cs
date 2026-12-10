
using ECommerce.API.Data;
using ECommerce.API.Models;
using ECommerce.API.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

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

    // Create order, update stock and clear cart
    // All database changes happen in one transaction
    public async Task CreateOrderAsync(Order order, Cart cart)
    {
        await using var transaction =
            await _context.Database.BeginTransactionAsync();

        try
        {
            // Save the order and its related items and payment
            await _context.Orders.AddAsync(order);

            // Reduce product stock
            foreach (var cartItem in cart.CartItems)
            {
                if (cartItem.Product == null)
                {
                    throw new InvalidOperationException(
                        "Product information is missing.");
                }

                cartItem.Product.StockQuantity -= cartItem.Quantity;
            }

            // Clear the customer's cart
            _context.CartItems.RemoveRange(cart.CartItems);

            // Save all changes
            await _context.SaveChangesAsync();

            // Confirm transaction
            await transaction.CommitAsync();
        }
        catch
        {
            // Undo all changes if something fails
            await transaction.RollbackAsync();
            throw;
        }
    }
}
