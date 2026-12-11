
using ECommerce.API.Models;
using ECommerce.API.Repositories.Interfaces;
using ECommerce.API.Services;
using Moq;
using Xunit;

namespace ECommerce.Tests.Service;

public class InventoryServiceTests
{
    private readonly Mock<IInventoryRepository> _mockRepository;
    private readonly InventoryService _inventoryService;

    public InventoryServiceTests()
    {
        _mockRepository = new Mock<IInventoryRepository>();

        _inventoryService = new InventoryService(
            _mockRepository.Object);
    }

    // Test 1: Get all inventory records
    [Fact]
    public async Task GetAllAsync_ReturnsInventoryList()
    {
        // Arrange
        var inventory = new List<Inventory>
        {
            new Inventory
            {
                InventoryId = 1,
                ProductId = 1,
                AvailableStock = 20,
                ReorderLevel = 5
            },
            new Inventory
            {
                InventoryId = 2,
                ProductId = 2,
                AvailableStock = 10,
                ReorderLevel = 5
            }
        };

        _mockRepository
            .Setup(r => r.GetAllAsync())
            .ReturnsAsync(inventory);

        // Act
        var result = await _inventoryService.GetAllAsync();

        // Assert
        Assert.Equal(2, result.Count);
        Assert.Equal(20, result[0].AvailableStock);
    }

    // Test 2: Get inventory by ID
    [Fact]
    public async Task GetByIdAsync_ExistingInventory_ReturnsInventory()
    {
        // Arrange
        var inventory = new Inventory
        {
            InventoryId = 1,
            ProductId = 1,
            AvailableStock = 20,
            ReorderLevel = 5
        };

        _mockRepository
            .Setup(r => r.GetByIdAsync(1))
            .ReturnsAsync(inventory);

        // Act
        var result = await _inventoryService.GetByIdAsync(1);

        // Assert
        Assert.NotNull(result);
        Assert.Equal(20, result.AvailableStock);
    }

    // Test 3: Get inventory by product ID
    [Fact]
    public async Task GetByProductIdAsync_ExistingProduct_ReturnsInventory()
    {
        // Arrange
        var inventory = new Inventory
        {
            InventoryId = 1,
            ProductId = 10,
            AvailableStock = 15,
            ReorderLevel = 5
        };

        _mockRepository
            .Setup(r => r.GetByProductIdAsync(10))
            .ReturnsAsync(inventory);

        // Act
        var result =
            await _inventoryService.GetByProductIdAsync(10);

        // Assert
        Assert.NotNull(result);
        Assert.Equal(10, result.ProductId);
        Assert.Equal(15, result.AvailableStock);
    }

    // Test 4: Successfully increase stock
    [Fact]
    public async Task AdjustStockAsync_ValidQuantity_IncreasesStock()
    {
        // Arrange
        var inventory = new Inventory
        {
            InventoryId = 1,
            ProductId = 10,
            AvailableStock = 20,
            ReorderLevel = 5
        };

        _mockRepository
            .Setup(r => r.GetByProductIdAsync(10))
            .ReturnsAsync(inventory);

        _mockRepository
            .Setup(r => r.UpdateAsync(It.IsAny<Inventory>()))
            .Returns(Task.CompletedTask);

        // Act
        var result =
            await _inventoryService.AdjustStockAsync(10, 5);

        // Assert
        Assert.True(result);
        Assert.Equal(25, inventory.AvailableStock);

        _mockRepository.Verify(
            r => r.UpdateAsync(inventory),
            Times.Once);
    }

    // Test 5: Reject zero or negative quantity
    [Theory]
    [InlineData(0)]
    [InlineData(-5)]
    public async Task AdjustStockAsync_InvalidQuantity_ReturnsFalse(
        int quantity)
    {
        // Act
        var result =
            await _inventoryService.AdjustStockAsync(10, quantity);

        // Assert
        Assert.False(result);

        _mockRepository.Verify(
            r => r.GetByProductIdAsync(It.IsAny<int>()),
            Times.Never);
    }

    // Test 6: Reject stock adjustment when inventory does not exist
    [Fact]
    public async Task AdjustStockAsync_InventoryNotFound_ReturnsFalse()
    {
        // Arrange
        _mockRepository
            .Setup(r => r.GetByProductIdAsync(10))
            .ReturnsAsync((Inventory?)null);

        // Act
        var result =
            await _inventoryService.AdjustStockAsync(10, 5);

        // Assert
        Assert.False(result);

        _mockRepository.Verify(
            r => r.UpdateAsync(It.IsAny<Inventory>()),
            Times.Never);
    }

    // Test 7: Get low-stock inventory
    [Fact]
    public async Task GetLowStockAsync_ReturnsLowStockItems()
    {
        // Arrange
        var inventory = new List<Inventory>
        {
            new Inventory
            {
                InventoryId = 1,
                ProductId = 1,
                AvailableStock = 3,
                ReorderLevel = 5
            }
        };

        _mockRepository
            .Setup(r => r.GetLowStockAsync())
            .ReturnsAsync(inventory);

        // Act
        var result = await _inventoryService.GetLowStockAsync();

        // Assert
        Assert.Single(result);
        Assert.Equal(3, result[0].AvailableStock);
    }

    // Test 8: Get out-of-stock inventory
    [Fact]
    public async Task GetOutOfStockAsync_ReturnsOutOfStockItems()
    {
        // Arrange
        var inventory = new List<Inventory>
        {
            new Inventory
            {
                InventoryId = 1,
                ProductId = 1,
                AvailableStock = 0,
                ReorderLevel = 5
            }
        };

        _mockRepository
            .Setup(r => r.GetOutOfStockAsync())
            .ReturnsAsync(inventory);

        // Act
        var result = await _inventoryService.GetOutOfStockAsync();

        // Assert
        Assert.Single(result);
        Assert.Equal(0, result[0].AvailableStock);
    }
}
