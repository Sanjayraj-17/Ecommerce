
using ECommerce.API.DTOs.Order;
using ECommerce.API.Models;
using ECommerce.API.Repositories.Interfaces;
using ECommerce.API.Services;
using Moq;
using Xunit;

namespace ECommerce.Tests.Service;

public class OrderServiceTests
{
    private readonly Mock<IOrderRepository> _mockOrderRepository;
    private readonly Mock<ICartRepository> _mockCartRepository;
    private readonly OrderService _orderService;

    public OrderServiceTests()
    {
        _mockOrderRepository = new Mock<IOrderRepository>();
        _mockCartRepository = new Mock<ICartRepository>();

        _orderService = new OrderService(
            _mockOrderRepository.Object,
            _mockCartRepository.Object);
    }

    // Helper method to create a sample cart
    private static Cart CreateSampleCart(int userId = 1)
    {
        var product = new Product
        {
            ProductId = 1,
            ProductName = "Wireless Mouse",
            Price = 599,
            StockQuantity = 25,
            IsActive = true,
            Inventory = new Inventory
            {
                ProductId = 1,
                AvailableStock = 25
            }
        };

        return new Cart
        {
            CartId = 10,
            UserId = userId,
            CartItems = new List<CartItem>
            {
                new CartItem
                {
                    CartItemId = 1,
                    CartId = 10,
                    ProductId = 1,
                    Quantity = 2,
                    Product = product
                }
            }
        };
    }

    // Test 1: Successfully create an order
    [Fact]
    public async Task CreateOrderAsync_ValidCart_CreatesOrder()
    {
        // Arrange
        int userId = 1;
        var cart = CreateSampleCart(userId);

        _mockCartRepository
            .Setup(r => r.GetByUserIdAsync(userId))
            .ReturnsAsync(cart);

        _mockOrderRepository
            .Setup(r => r.CreateOrderAsync(
                It.IsAny<Order>(), cart))
            .Returns(Task.CompletedTask);

        var dto = new CreateOrderDto
        {
            ShippingAddress = "123, Anna Nagar, Madurai",
            PaymentMethod = "CashOnDelivery"
        };

        // Act
        var result = await _orderService.CreateOrderAsync(userId, dto);

        // Assert
        Assert.Equal(userId, cart.UserId);
        Assert.Equal(1198, result.TotalAmount);
        Assert.Equal("Pending", result.OrderStatus);
        Assert.Equal("CashOnDelivery", result.PaymentMethod);
        Assert.Equal("Pending", result.PaymentStatus);
        Assert.Equal("Wireless Mouse", result.Items[0].ProductName);
        Assert.Equal(2, result.Items[0].Quantity);
        Assert.Single(result.Items);

        _mockOrderRepository.Verify(
            r => r.CreateOrderAsync(
                It.IsAny<Order>(), cart),
            Times.Once);
    }

    // Test 2: Reject checkout when cart is empty
    [Fact]
    public async Task CreateOrderAsync_EmptyCart_ThrowsException()
    {
        // Arrange
        int userId = 1;

        var emptyCart = new Cart
        {
            CartId = 10,
            UserId = userId,
            CartItems = new List<CartItem>()
        };

        _mockCartRepository
            .Setup(r => r.GetByUserIdAsync(userId))
            .ReturnsAsync(emptyCart);

        var dto = new CreateOrderDto
        {
            ShippingAddress = "123, Anna Nagar, Madurai",
            PaymentMethod = "CashOnDelivery"
        };

        // Act & Assert
        var exception =
            await Assert.ThrowsAsync<InvalidOperationException>(
                () => _orderService.CreateOrderAsync(userId, dto));

        Assert.Equal("Your cart is empty.", exception.Message);

        _mockOrderRepository.Verify(
            r => r.CreateOrderAsync(
                It.IsAny<Order>(), It.IsAny<Cart>()),
            Times.Never);
    }

    // Test 3: Reject unsupported payment method
    [Fact]
    public async Task CreateOrderAsync_InvalidPaymentMethod_ThrowsException()
    {
        // Arrange
        var dto = new CreateOrderDto
        {
            ShippingAddress = "123, Anna Nagar, Madurai",
            PaymentMethod = "CreditCard"
        };

        // Act & Assert
        var exception =
            await Assert.ThrowsAsync<InvalidOperationException>(
                () => _orderService.CreateOrderAsync(1, dto));

        Assert.Equal(
            "Invalid payment method. Only Cash on Delivery is supported.",
            exception.Message);

        _mockCartRepository.Verify(
            r => r.GetByUserIdAsync(It.IsAny<int>()),
            Times.Never);
    }

    // Test 4: Reject order when stock is insufficient
    [Fact]
    public async Task CreateOrderAsync_InsufficientStock_ThrowsException()
    {
        // Arrange
        int userId = 1;
        var cart = CreateSampleCart(userId);

        cart.CartItems.First().Product!.StockQuantity = 1;
        cart.CartItems.First().Product!.Inventory!.AvailableStock = 1;

        _mockCartRepository
            .Setup(r => r.GetByUserIdAsync(userId))
            .ReturnsAsync(cart);

        var dto = new CreateOrderDto
        {
            ShippingAddress = "123, Anna Nagar, Madurai",
            PaymentMethod = "CashOnDelivery"
        };

        // Act & Assert
        var exception =
            await Assert.ThrowsAsync<InvalidOperationException>(
                () => _orderService.CreateOrderAsync(userId, dto));

        Assert.Equal(
            "Insufficient stock for Wireless Mouse.",
            exception.Message);

        _mockOrderRepository.Verify(
            r => r.CreateOrderAsync(
                It.IsAny<Order>(), It.IsAny<Cart>()),
            Times.Never);
    }

    // Test 5: Reject inactive product
    [Fact]
    public async Task CreateOrderAsync_InactiveProduct_ThrowsException()
    {
        // Arrange
        int userId = 1;
        var cart = CreateSampleCart(userId);

        cart.CartItems.First().Product!.IsActive = false;

        _mockCartRepository
            .Setup(r => r.GetByUserIdAsync(userId))
            .ReturnsAsync(cart);

        var dto = new CreateOrderDto
        {
            ShippingAddress = "123, Anna Nagar, Madurai",
            PaymentMethod = "CashOnDelivery"
        };

        // Act & Assert
        var exception =
            await Assert.ThrowsAsync<InvalidOperationException>(
                () => _orderService.CreateOrderAsync(userId, dto));

        Assert.Equal(
            "One or more products are unavailable.",
            exception.Message);

        _mockOrderRepository.Verify(
            r => r.CreateOrderAsync(
                It.IsAny<Order>(), It.IsAny<Cart>()),
            Times.Never);
    }

    // Test 6: Customer can retrieve their own orders
    [Fact]
    public async Task GetMyOrdersAsync_ExistingOrders_ReturnsOrders()
    {
        // Arrange
        int userId = 1;

        var order = new Order
        {
            OrderId = 1,
            UserId = userId,
            TotalAmount = 1198,
            OrderStatus = "Pending",
            ShippingAddress = "123, Anna Nagar, Madurai",
            OrderItems = new List<OrderItem>
            {
                new OrderItem
                {
                    OrderItemId = 1,
                    ProductId = 1,
                    Quantity = 2,
                    UnitPrice = 599,
                    Product = new Product
                    {
                        ProductId = 1,
                        ProductName = "Wireless Mouse"
                    }
                }
            },
            Payment = new Payment
            {
                PaymentMethod = "CashOnDelivery",
                PaymentStatus = "Pending",
                Amount = 1198
            }
        };

        _mockOrderRepository
            .Setup(r => r.GetOrdersByUserIdAsync(userId))
            .ReturnsAsync(new List<Order> { order });

        // Act
        var result = await _orderService.GetMyOrdersAsync(userId);

        // Assert
        Assert.Single(result);
        Assert.Equal(1, result[0].OrderId);
        Assert.Equal(1198, result[0].TotalAmount);
        Assert.Equal("Wireless Mouse", result[0].Items[0].ProductName);
        Assert.Equal("CashOnDelivery", result[0].PaymentMethod);
    }

    // Test 7: Customer cannot access another customer's order
    [Fact]
    public async Task GetOrderByIdAsync_DifferentUser_ReturnsNull()
    {
        // Arrange
        int orderOwnerId = 1;
        int anotherUserId = 2;

        var order = new Order
        {
            OrderId = 1,
            UserId = orderOwnerId,
            TotalAmount = 1198,
            OrderStatus = "Pending",
            OrderItems = new List<OrderItem>(),
            Payment = new Payment
            {
                PaymentMethod = "CashOnDelivery",
                PaymentStatus = "Pending"
            }
        };

        _mockOrderRepository
            .Setup(r => r.GetByIdAsync(1))
            .ReturnsAsync(order);

        // Act
        var result = await _orderService.GetOrderByIdAsync(
            anotherUserId, 1);

        // Assert
        Assert.Null(result);
    }
}
