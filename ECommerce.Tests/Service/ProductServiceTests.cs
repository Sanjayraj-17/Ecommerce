
using ECommerce.API.Models;
using ECommerce.API.Services;
using ECommerce.API.Repositories.Interfaces;
using Moq;
using Xunit;

namespace ECommerce.Tests.Service;

public class ProductServiceTests
{
    private readonly Mock<IProductRepository> _mockProductRepository;
    private readonly Mock<ICategoryRepository> _mockCategoryRepository;
    private readonly ProductService _productService;

    public ProductServiceTests()
    {
        _mockProductRepository = new Mock<IProductRepository>();
        _mockCategoryRepository = new Mock<ICategoryRepository>();

        _productService = new ProductService(
            _mockProductRepository.Object,
            _mockCategoryRepository.Object);
    }

    // Test 1: Get all products
    [Fact]
    public async Task GetAllAsync_ReturnsProducts()
    {
        // Arrange
        var products = new List<Product>
        {
            new Product
            {
                ProductId = 1,
                ProductName = "Wireless Mouse",
                Price = 599,
                StockQuantity = 25
            }
        };

        _mockProductRepository
            .Setup(r => r.GetAllAsync())
            .ReturnsAsync(products);

        // Act
        var result = await _productService.GetAllAsync();

        // Assert
        Assert.Single(result);
        Assert.Equal("Wireless Mouse", result[0].ProductName);
    }

    // Test 2: Get product by valid ID
    [Fact]
    public async Task GetByIdAsync_ExistingId_ReturnsProduct()
    {
        // Arrange
        var product = new Product
        {
            ProductId = 1,
            ProductName = "Wireless Mouse",
            Price = 599,
            StockQuantity = 25
        };

        _mockProductRepository
            .Setup(r => r.GetByIdAsync(1))
            .ReturnsAsync(product);

        // Act
        var result = await _productService.GetByIdAsync(1);

        // Assert
        Assert.NotNull(result);
        Assert.Equal("Wireless Mouse", result.ProductName);
    }

    // Test 3: Get product by invalid ID
    [Fact]
    public async Task GetByIdAsync_InvalidId_ReturnsNull()
    {
        // Arrange
        _mockProductRepository
            .Setup(r => r.GetByIdAsync(99))
            .ReturnsAsync((Product?)null);

        // Act
        var result = await _productService.GetByIdAsync(99);

        // Assert
        Assert.Null(result);
    }

    // Test 4: Add valid product without category
    [Fact]
    public async Task AddAsync_ValidProduct_ReturnsTrue()
    {
        // Arrange
        var product = new Product
        {
            ProductName = "Keyboard",
            Price = 999,
            StockQuantity = 10
        };

        _mockProductRepository
            .Setup(r => r.AddAsync(product))
            .Returns(Task.CompletedTask);

        // Act
        var result = await _productService.AddAsync(product);

        // Assert
        Assert.True(result);

        _mockProductRepository.Verify(
            r => r.AddAsync(product),
            Times.Once);
    }

    // Test 5: Add product with invalid details
    [Fact]
    public async Task AddAsync_InvalidProduct_ReturnsFalse()
    {
        // Arrange
        var product = new Product
        {
            ProductName = "",
            Price = 0,
            StockQuantity = -1
        };

        // Act
        var result = await _productService.AddAsync(product);

        // Assert
        Assert.False(result);

        _mockProductRepository.Verify(
            r => r.AddAsync(It.IsAny<Product>()),
            Times.Never);
    }

    // Test 6: Add product with non-existing category
    [Fact]
    public async Task AddAsync_InvalidCategory_ReturnsFalse()
    {
        // Arrange
        var product = new Product
        {
            ProductName = "Keyboard",
            Price = 999,
            StockQuantity = 10,
            CategoryId = 99
        };

        _mockCategoryRepository
            .Setup(r => r.GetByIdAsync(99))
            .ReturnsAsync((Category?)null);

        // Act
        var result = await _productService.AddAsync(product);

        // Assert
        Assert.False(result);

        _mockProductRepository.Verify(
            r => r.AddAsync(It.IsAny<Product>()),
            Times.Never);
    }

    // Test 7: Update existing product
    [Fact]
    public async Task UpdateAsync_ExistingProduct_ReturnsTrue()
    {
        // Arrange
        var existingProduct = new Product
        {
            ProductId = 1,
            ProductName = "Old Mouse",
            Price = 499,
            StockQuantity = 5
        };

        var updatedProduct = new Product
        {
            ProductName = "Wireless Mouse",
            Description = "Updated mouse",
            Price = 599,
            StockQuantity = 25,
            ImageUrl = "mouse.jpg",
            IsActive = true
        };

        _mockProductRepository
            .Setup(r => r.GetByIdAsync(1))
            .ReturnsAsync(existingProduct);

        _mockProductRepository
            .Setup(r => r.UpdateAsync(existingProduct))
            .Returns(Task.CompletedTask);

        // Act
        var result = await _productService.UpdateAsync(1, updatedProduct);

        // Assert
        Assert.True(result);
        Assert.Equal("Wireless Mouse", existingProduct.ProductName);
        Assert.Equal(599, existingProduct.Price);

        _mockProductRepository.Verify(
            r => r.UpdateAsync(existingProduct),
            Times.Once);
    }

    // Test 8: Update product that does not exist
    [Fact]
    public async Task UpdateAsync_InvalidId_ReturnsFalse()
    {
        // Arrange
        var product = new Product
        {
            ProductName = "Keyboard",
            Price = 999,
            StockQuantity = 10
        };

        _mockProductRepository
            .Setup(r => r.GetByIdAsync(99))
            .ReturnsAsync((Product?)null);

        // Act
        var result = await _productService.UpdateAsync(99, product);

        // Assert
        Assert.False(result);

        _mockProductRepository.Verify(
            r => r.UpdateAsync(It.IsAny<Product>()),
            Times.Never);
    }

    // Test 9: Delete existing product
    [Fact]
    public async Task DeleteAsync_ExistingId_ReturnsTrue()
    {
        // Arrange
        var product = new Product
        {
            ProductId = 1,
            ProductName = "Wireless Mouse",
            Price = 599,
            StockQuantity = 25
        };

        _mockProductRepository
            .Setup(r => r.GetByIdAsync(1))
            .ReturnsAsync(product);

        _mockProductRepository
            .Setup(r => r.DeleteAsync(product))
            .Returns(Task.CompletedTask);

        // Act
        var result = await _productService.DeleteAsync(1);

        // Assert
        Assert.True(result);

        _mockProductRepository.Verify(
            r => r.DeleteAsync(product),
            Times.Once);
    }

    // Test 10: Delete product that does not exist
    [Fact]
    public async Task DeleteAsync_InvalidId_ReturnsFalse()
    {
        // Arrange
        _mockProductRepository
            .Setup(r => r.GetByIdAsync(99))
            .ReturnsAsync((Product?)null);

        // Act
        var result = await _productService.DeleteAsync(99);

        // Assert
        Assert.False(result);

        _mockProductRepository.Verify(
            r => r.DeleteAsync(It.IsAny<Product>()),
            Times.Never);
    }

    // Test 11: AddAsync creates Inventory matching initial StockQuantity
    [Fact]
    public async Task AddAsync_ValidProduct_CreatesMatchingInventory()
    {
        // Arrange
        var product = new Product
        {
            ProductName = "Mechanical Keyboard",
            Price = 2499,
            StockQuantity = 18
        };

        _mockProductRepository
            .Setup(r => r.AddAsync(product))
            .Returns(Task.CompletedTask);

        // Act
        var result = await _productService.AddAsync(product);

        // Assert
        Assert.True(result);
        Assert.NotNull(product.Inventory);
        Assert.Equal(18, product.Inventory!.AvailableStock);
    }

    // Test 12: UpdateAsync keeps Product.StockQuantity and Inventory.AvailableStock synchronized
    [Fact]
    public async Task UpdateAsync_ExistingProduct_SynchronizesStockAndInventory()
    {
        // Arrange
        var initialTime = new DateTime(2026, 12, 10, 0, 0, 0, DateTimeKind.Utc);
        var existingProduct = new Product
        {
            ProductId = 1,
            ProductName = "Old Mouse",
            Price = 499,
            StockQuantity = 10,
            Inventory = new Inventory
            {
                InventoryId = 1,
                ProductId = 1,
                AvailableStock = 10,
                ReorderLevel = 5,
                LastUpdated = initialTime
            }
        };

        var updatedProduct = new Product
        {
            ProductName = "Updated Mouse",
            Description = "Updated",
            Price = 599,
            StockQuantity = 30,
            IsActive = false
        };

        _mockProductRepository
            .Setup(r => r.GetByIdAsync(1))
            .ReturnsAsync(existingProduct);

        _mockProductRepository
            .Setup(r => r.UpdateAsync(existingProduct))
            .Returns(Task.CompletedTask);

        // Act
        var result = await _productService.UpdateAsync(1, updatedProduct);

        // Assert
        Assert.True(result);
        Assert.Equal(30, existingProduct.StockQuantity);
        Assert.Equal(30, existingProduct.Inventory!.AvailableStock);
        Assert.False(existingProduct.IsActive);
    }
}
