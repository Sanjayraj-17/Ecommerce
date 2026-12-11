
using ECommerce.API.DTOs.Order;
using ECommerce.API.Models;
using ECommerce.API.Repositories.Interfaces;
using ECommerce.API.Services.Interfaces;

namespace ECommerce.API.Services;

public class OrderService : IOrderService
{
    private readonly IOrderRepository _orderRepository;
    private readonly ICartRepository _cartRepository;

    public OrderService(
        IOrderRepository orderRepository,
        ICartRepository cartRepository)
    {
        _orderRepository = orderRepository;
        _cartRepository = cartRepository;
    }

    // Create a new order from the customer's cart
    public async Task<OrderResponseDto> CreateOrderAsync(
        int userId,
        CreateOrderDto dto)
    {
        // 1. Validate payment method
        if (dto.PaymentMethod != "CashOnDelivery")
        {
            throw new InvalidOperationException(
                "Invalid payment method. Only Cash on Delivery is supported.");
        }

        // 2. Get the customer's cart
        var cart = await _cartRepository.GetByUserIdAsync(userId);

        if (cart == null || !cart.CartItems.Any())
        {
            throw new InvalidOperationException("Your cart is empty.");
        }

        // 3. Validate products and calculate total
        decimal totalAmount = 0;

        foreach (var item in cart.CartItems)
        {
            if (item.Product == null || !item.Product.IsActive)
            {
                throw new InvalidOperationException(
                    "One or more products are unavailable.");
            }

            if (item.Product.Inventory == null)
            {
                throw new InvalidOperationException(
                    $"Inventory not found for {item.Product.ProductName}.");
            }

            if (item.Quantity <= 0 ||
                item.Quantity > item.Product.Inventory.AvailableStock)
            {
                throw new InvalidOperationException(
                    $"Insufficient stock for {item.Product.ProductName}.");
            }

            totalAmount += item.Product.Price * item.Quantity;
        }

        // 4. Create the Order
        var order = new Order
        {
            UserId = userId,
            OrderDate = DateTime.UtcNow,
            TotalAmount = totalAmount,
            OrderStatus = "Pending",
            ShippingAddress = dto.ShippingAddress,

            // 5. Create OrderItems
            OrderItems = cart.CartItems.Select(item =>
                new OrderItem
                {
                    ProductId = item.ProductId,
                    Product = item.Product,
                    Quantity = item.Quantity,

                    // Save price at the time of purchase
                    UnitPrice = item.Product!.Price
                }).ToList(),

            // 6. Create Payment record
            Payment = new Payment
            {
                PaymentMethod = dto.PaymentMethod,
                Amount = totalAmount,
                PaymentStatus = "Pending",
                CreatedAt = DateTime.UtcNow
            }
        };

        // 7. Save order, reduce inventory and clear cart
        await _orderRepository.CreateOrderAsync(order, cart);

        // 8. Return order details
        return MapToOrderResponse(order);
    }

    // Get all orders belonging to a customer
    public async Task<List<OrderResponseDto>> GetMyOrdersAsync(
        int userId)
    {
        var orders =
            await _orderRepository.GetOrdersByUserIdAsync(userId);

        return orders.Select(MapToOrderResponse).ToList();
    }

    // Get a specific order belonging to a customer
    public async Task<OrderResponseDto?> GetOrderByIdAsync(
        int userId,
        int orderId)
    {
        var order = await _orderRepository.GetByIdAsync(orderId);

        if (order == null || order.UserId != userId)
        {
            return null;
        }

        return MapToOrderResponse(order);
    }

    // Convert Order model into OrderResponseDto
    private static OrderResponseDto MapToOrderResponse(Order order)
    {
        return new OrderResponseDto
        {
            OrderId = order.OrderId,
            OrderDate = order.OrderDate,
            TotalAmount = order.TotalAmount,
            OrderStatus = order.OrderStatus,
            ShippingAddress = order.ShippingAddress,

            PaymentMethod = order.Payment?.PaymentMethod ?? string.Empty,
            PaymentStatus = order.Payment?.PaymentStatus ?? string.Empty,

            Items = order.OrderItems.Select(item =>
                new OrderItemResponseDto
                {
                    OrderItemId = item.OrderItemId,
                    ProductId = item.ProductId,
                    ProductName = item.Product?.ProductName ?? string.Empty,
                    UnitPrice = item.UnitPrice,
                    Quantity = item.Quantity,
                    Subtotal = item.UnitPrice * item.Quantity
                }).ToList()
        };
    }
}
