using ECommerce.API.Models;

namespace ECommerce.API.Repositories.Interfaces;

public interface IOrderRepository
{
    Task<List<Order>> GetOrdersByUserIdAsync(int userId);

    Task<Order?> GetByIdAsync(int orderId);

    // Save order, update stock and clear cart together
    Task CreateOrderAsync(Order order, Cart cart);
}