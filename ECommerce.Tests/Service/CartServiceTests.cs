
using ECommerce.API.DTOs.Cart;
using ECommerce.API.Models;
using ECommerce.API.Repositories.Interfaces;
using ECommerce.API.Services;
using Moq;
using Xunit;

namespace ECommerce.Tests.Service;

public class CartServiceTests
{
    private readonly Mock<ICartRepository> _mockCartRepository;
    private readonly Mock<IProductRepository> _mockProductRepository;
    private readonly CartService _cartService;

    public CartServiceTests()
    {
        _mockCartRepository = new Mock<ICartRepository>();
        _mockProductRepository = new Mock<IProductRepository>();

        _cartService = new CartService(
            _mockCartRepository.Object,
            _mockProductRepository.Object);
    }

    // Test 1: Get empty cart for a new customer
    [Fact]
    public async Task GetCartAsync_NewCustomer_ReturnsEmptyCart()
    {
        // Arrange
        int userId = 1;

        _mockCartRepository
            .Setup(r => r.GetByUserIdAsync(userId))
            .ReturnsAsync((Cart?)null);

        // Act
        var result = await _cartService.GetCartAsync(userId);

        // Assert
        Assert.Equal(userId, result.UserId);
        Assert.Equal(0, result.CartId);
        Assert.Empty(result.Items);
        Assert.Equal(0, result.TotalAmount);
        Assert.Equal(0, result.TotalItems);
    }


    // Test 2: Get existing cart with products
    [Fact]
    public async Task GetCartAsync_ExistingCart_ReturnsCartWithItems()
    {
        // Arrange
        int userId = 1;

        var cart = new Cart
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
                    Product = new Product
                    {
                        ProductId = 1,
                        ProductName = "Wireless Mouse",
                        Price = 599,
                        StockQuantity = 25,
                        ImageUrl = "mouse.jpg"
                    }
                }
            }
        };

        _mockCartRepository
            .Setup(r => r.GetByUserIdAsync(userId))
            .ReturnsAsync(cart);

        // Act
        var result = await _cartService.GetCartAsync(userId);

        // Assert
        Assert.Equal(10, result.CartId);
        Assert.Equal(userId, result.UserId);
        Assert.Single(result.Items);
        Assert.Equal("Wireless Mouse", result.Items[0].ProductName);
        Assert.Equal(599, result.Items[0].Price);
        Assert.Equal(2, result.Items[0].Quantity);
        Assert.Equal(1198, result.Items[0].Subtotal);
        Assert.Equal(1198, result.TotalAmount);
        Assert.Equal(2, result.TotalItems);
    }


    // Test 3: Add a new product to cart
    [Fact]
    public async Task AddToCartAsync_ValidProduct_AddsProductToCart()
    {
        // Arrange
        int userId = 1;

        var product = new Product
        {
            ProductId = 1,
            ProductName = "Wireless Mouse",
            Price = 599,
            StockQuantity = 25,
            IsActive = true,
            ImageUrl = "mouse.jpg",
            Inventory = new Inventory
            {
                ProductId = 1,
                AvailableStock = 25
            }
        };

        var cart = new Cart
        {
            CartId = 10,
            UserId = userId
        };

        _mockProductRepository
            .Setup(r => r.GetByIdAsync(1))
            .ReturnsAsync(product);

        _mockCartRepository
            .Setup(r => r.GetByUserIdAsync(userId))
            .ReturnsAsync((Cart?)null)
            .Callback(() => { });

        _mockCartRepository
            .Setup(r => r.AddAsync(It.IsAny<Cart>()))
            .Callback<Cart>(c => c.CartId = 10)
            .Returns(Task.CompletedTask);

        _mockCartRepository
            .Setup(r => r.GetCartItemAsync(10, 1))
            .ReturnsAsync((CartItem?)null);

        _mockCartRepository
            .Setup(r => r.AddCartItemAsync(It.IsAny<CartItem>()))
            .Returns(Task.CompletedTask);

        var updatedCart = new Cart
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

        _mockCartRepository
            .SetupSequence(r => r.GetByUserIdAsync(userId))
            .ReturnsAsync((Cart?)null)
            .ReturnsAsync(updatedCart);

        var dto = new AddToCartDto
        {
            ProductId = 1,
            Quantity = 2
        };

        // Act
        var result = await _cartService.AddToCartAsync(userId, dto);

        // Assert
        Assert.Single(result.Items);
        Assert.Equal("Wireless Mouse", result.Items[0].ProductName);
        Assert.Equal(2, result.Items[0].Quantity);
        Assert.Equal(1198, result.TotalAmount);

        _mockCartRepository.Verify(
            r => r.AddCartItemAsync(It.IsAny<CartItem>()),
            Times.Once);
    }

    // Test 4: Increase quantity when product already exists
    [Fact]
    public async Task AddToCartAsync_ExistingProduct_IncreasesQuantity()
    {
        // Arrange
        int userId = 1;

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

        var existingItem = new CartItem
        {
            CartItemId = 1,
            CartId = 10,
            ProductId = 1,
            Quantity = 2,
            Product = product
        };

        var cart = new Cart
        {
            CartId = 10,
            UserId = userId,
            CartItems = new List<CartItem> { existingItem }
        };

        _mockProductRepository
            .Setup(r => r.GetByIdAsync(1))
            .ReturnsAsync(product);

        _mockCartRepository
            .SetupSequence(r => r.GetByUserIdAsync(userId))
            .ReturnsAsync(cart)
            .ReturnsAsync(cart);

        _mockCartRepository
            .Setup(r => r.GetCartItemAsync(10, 1))
            .ReturnsAsync(existingItem);

        _mockCartRepository
            .Setup(r => r.UpdateCartItemAsync(existingItem))
            .Returns(Task.CompletedTask);

        var dto = new AddToCartDto
        {
            ProductId = 1,
            Quantity = 3
        };

        // Act
        var result = await _cartService.AddToCartAsync(userId, dto);

        // Assert
        Assert.Equal(5, existingItem.Quantity);
        Assert.Equal(5, result.Items[0].Quantity);
        Assert.Equal(2995, result.TotalAmount);

        _mockCartRepository.Verify(
            r => r.UpdateCartItemAsync(existingItem),
            Times.Once);

        _mockCartRepository.Verify(
            r => r.AddCartItemAsync(It.IsAny<CartItem>()),
            Times.Never);
    }

    // Test 5: Reject product that does not exist
    [Fact]
    public async Task AddToCartAsync_ProductNotFound_ThrowsException()
    {
        // Arrange
        int userId = 1;

        _mockProductRepository
            .Setup(r => r.GetByIdAsync(99))
            .ReturnsAsync((Product?)null);

        var dto = new AddToCartDto
        {
            ProductId = 99,
            Quantity = 1
        };

        // Act & Assert
        var exception = await Assert.ThrowsAsync<InvalidOperationException>(
            () => _cartService.AddToCartAsync(userId, dto));

        Assert.Equal("Product is unavailable.", exception.Message);

        _mockCartRepository.Verify(
            r => r.AddCartItemAsync(It.IsAny<CartItem>()),
            Times.Never);
    }

    // Test 6: Reject quantity greater than available stock
    [Fact]
    public async Task AddToCartAsync_InsufficientStock_ThrowsException()
    {
        // Arrange
        int userId = 1;

        var product = new Product
        {
            ProductId = 1,
            ProductName = "Wireless Mouse",
            Price = 599,
            StockQuantity = 2,
            IsActive = true,
            Inventory = new Inventory
            {
                ProductId = 1,
                AvailableStock = 2
            }
        };

        _mockProductRepository
            .Setup(r => r.GetByIdAsync(1))
            .ReturnsAsync(product);

        var dto = new AddToCartDto
        {
            ProductId = 1,
            Quantity = 5
        };

        // Act & Assert
        var exception = await Assert.ThrowsAsync<InvalidOperationException>(
            () => _cartService.AddToCartAsync(userId, dto));

        Assert.Equal("Insufficient product stock.", exception.Message);

        _mockCartRepository.Verify(
            r => r.AddCartItemAsync(It.IsAny<CartItem>()),
            Times.Never);
    }

    // Test 7: Update existing cart item quantity
    [Fact]
    public async Task UpdateCartItemAsync_ValidQuantity_UpdatesItem()
    {
        // Arrange
        int userId = 1;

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

        var cartItem = new CartItem
        {
            CartItemId = 5,
            CartId = 10,
            ProductId = 1,
            Quantity = 2,
            Product = product
        };

        var cart = new Cart
        {
            CartId = 10,
            UserId = userId,
            CartItems = new List<CartItem> { cartItem }
        };

        _mockCartRepository
            .SetupSequence(r => r.GetByUserIdAsync(userId))
            .ReturnsAsync(cart)
            .ReturnsAsync(cart);

        _mockCartRepository
            .Setup(r => r.UpdateCartItemAsync(cartItem))
            .Returns(Task.CompletedTask);

        var dto = new UpdateCartItemDto
        {
            Quantity = 4
        };

        // Act
        var result = await _cartService.UpdateCartItemAsync(
            userId, 5, dto);

        // Assert
        Assert.Equal(4, cartItem.Quantity);
        Assert.Equal(4, result.Items[0].Quantity);
        Assert.Equal(2396, result.TotalAmount);
        Assert.Equal(4, result.TotalItems);

        _mockCartRepository.Verify(
            r => r.UpdateCartItemAsync(cartItem),
            Times.Once);
    }

    // Test 8: Remove cart item
    [Fact]
    public async Task RemoveCartItemAsync_ExistingItem_RemovesItem()
    {
        // Arrange
        int userId = 1;

        var product = new Product
        {
            ProductId = 1,
            ProductName = "Wireless Mouse",
            Price = 599,
            StockQuantity = 25
        };

        var cartItem = new CartItem
        {
            CartItemId = 5,
            CartId = 10,
            ProductId = 1,
            Quantity = 2,
            Product = product
        };

        var cart = new Cart
        {
            CartId = 10,
            UserId = userId,
            CartItems = new List<CartItem> { cartItem }
        };

        var emptyCart = new Cart
        {
            CartId = 10,
            UserId = userId,
            CartItems = new List<CartItem>()
        };

        _mockCartRepository
            .SetupSequence(r => r.GetByUserIdAsync(userId))
            .ReturnsAsync(cart)
            .ReturnsAsync(emptyCart);

        _mockCartRepository
            .Setup(r => r.RemoveCartItemAsync(cartItem))
            .Returns(Task.CompletedTask);

        // Act
        var result = await _cartService.RemoveCartItemAsync(userId, 5);

        // Assert
        Assert.Empty(result.Items);
        Assert.Equal(0, result.TotalAmount);
        Assert.Equal(0, result.TotalItems);

        _mockCartRepository.Verify(
            r => r.RemoveCartItemAsync(cartItem),
            Times.Once);
    }

    // Test 9: Reject update when quantity exceeds stock
    [Fact]
    public async Task UpdateCartItemAsync_InsufficientStock_ThrowsException()
    {
        // Arrange
        int userId = 1;

        var product = new Product
        {
            ProductId = 1,
            ProductName = "Wireless Mouse",
            Price = 599,
            StockQuantity = 10,
            Inventory = new Inventory
            {
                ProductId = 1,
                AvailableStock = 10
            }
        };

        var cartItem = new CartItem
        {
            CartItemId = 5,
            CartId = 10,
            ProductId = 1,
            Quantity = 2,
            Product = product
        };

        var cart = new Cart
        {
            CartId = 10,
            UserId = userId,
            CartItems = new List<CartItem> { cartItem }
        };

        _mockCartRepository
            .Setup(r => r.GetByUserIdAsync(userId))
            .ReturnsAsync(cart);

        var dto = new UpdateCartItemDto
        {
            Quantity = 30
        };

        // Act & Assert
        var exception = await Assert.ThrowsAsync<InvalidOperationException>(
            () => _cartService.UpdateCartItemAsync(userId, 5, dto));

        Assert.Equal("Insufficient product stock.", exception.Message);
        Assert.Equal(2, cartItem.Quantity);

        _mockCartRepository.Verify(
            r => r.UpdateCartItemAsync(It.IsAny<CartItem>()),
            Times.Never);
    }

    // Test 10: Reject removal of non-existing cart item
    [Fact]
    public async Task RemoveCartItemAsync_InvalidItemId_ThrowsException()
    {
        // Arrange
        int userId = 1;

        var cart = new Cart
        {
            CartId = 10,
            UserId = userId,
            CartItems = new List<CartItem>()
        };

        _mockCartRepository
            .Setup(r => r.GetByUserIdAsync(userId))
            .ReturnsAsync(cart);

        // Act & Assert
        var exception = await Assert.ThrowsAsync<InvalidOperationException>(
            () => _cartService.RemoveCartItemAsync(userId, 99));

        Assert.Equal("Cart item not found.", exception.Message);

        _mockCartRepository.Verify(
            r => r.RemoveCartItemAsync(It.IsAny<CartItem>()),
            Times.Never);
    }

}
