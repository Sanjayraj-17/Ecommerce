using ECommerce.API.DTOs.Order;

namespace ECommerce.API.Services.Interfaces;

public interface IOrderService
{
    // Place a new order from the customer's cart
    Task<OrderResponseDto> CreateOrderAsync(
        int userId,
        CreateOrderDto dto);

    // Get all orders belonging to a customer
    Task<List<OrderResponseDto>> GetMyOrdersAsync(int userId);

    // Get a particular order
    Task<OrderResponseDto?> GetOrderByIdAsync(
        int userId,
        int orderId);
}