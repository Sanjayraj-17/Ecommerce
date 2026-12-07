
using ECommerce.API.DTOs.Category;
using ECommerce.API.Models;
using ECommerce.API.Services;
using ECommerce.API.Repositories.Interfaces;
using Moq;
using Xunit;

namespace ECommerce.Tests.Service;

public class CategoryServiceTests
{
    private readonly Mock<ICategoryRepository> _mockRepository;
    private readonly CategoryService _categoryService;

    public CategoryServiceTests()
    {
        _mockRepository = new Mock<ICategoryRepository>();

        _categoryService = new CategoryService(
            _mockRepository.Object);
    }

    // Test 1: Get all categories
    [Fact]
    public async Task GetAllAsync_ReturnsCategories()
    {
        // Arrange
        var categories = new List<Category>
        {
            new Category
            {
                CategoryId = 1,
                CategoryName = "Electronics",
                Description = "Electronic products"
            }
        };

        _mockRepository
            .Setup(r => r.GetAllAsync())
            .ReturnsAsync(categories);

        // Act
        var result = await _categoryService.GetAllAsync();

        // Assert
        Assert.Single(result);
        Assert.Equal("Electronics", result[0].CategoryName);
    }

    // Test 2: Get category by valid ID
    [Fact]
    public async Task GetByIdAsync_ExistingId_ReturnsCategory()
    {
        // Arrange
        var category = new Category
        {
            CategoryId = 1,
            CategoryName = "Electronics",
            Description = "Electronic products"
        };

        _mockRepository
            .Setup(r => r.GetByIdAsync(1))
            .ReturnsAsync(category);

        // Act
        var result = await _categoryService.GetByIdAsync(1);

        // Assert
        Assert.NotNull(result);
        Assert.Equal("Electronics", result.CategoryName);
    }

    // Test 3: Get category by invalid ID
    [Fact]
    public async Task GetByIdAsync_InvalidId_ReturnsNull()
    {
        // Arrange
        _mockRepository
            .Setup(r => r.GetByIdAsync(99))
            .ReturnsAsync((Category?)null);

        // Act
        var result = await _categoryService.GetByIdAsync(99);

        // Assert
        Assert.Null(result);
    }

    // Test 4: Create a new category
    [Fact]
    public async Task CreateAsync_NewCategory_ReturnsCategory()
    {
        // Arrange
        var dto = new CreateCategoryDto
        {
            CategoryName = " Electronics ",
            Description = " Electronic products "
        };

        _mockRepository
            .Setup(r => r.GetAllAsync())
            .ReturnsAsync(new List<Category>());

        _mockRepository
            .Setup(r => r.AddAsync(It.IsAny<Category>()))
            .Callback<Category>(c => c.CategoryId = 1)
            .Returns(Task.CompletedTask);

        // Act
        var result = await _categoryService.CreateAsync(dto);

        // Assert
        Assert.Equal(1, result.CategoryId);
        Assert.Equal("Electronics", result.CategoryName);
        Assert.Equal("Electronic products", result.Description);

        _mockRepository.Verify(
            r => r.AddAsync(It.IsAny<Category>()),
            Times.Once);
    }

    // Test 5: Create duplicate category
    [Fact]
    public async Task CreateAsync_DuplicateCategory_ThrowsException()
    {
        // Arrange
        var dto = new CreateCategoryDto
        {
            CategoryName = "electronics"
        };

        _mockRepository
            .Setup(r => r.GetAllAsync())
            .ReturnsAsync(new List<Category>
            {
                new Category
                {
                    CategoryId = 1,
                    CategoryName = "Electronics"
                }
            });

        // Act & Assert
        await Assert.ThrowsAsync<InvalidOperationException>(
            () => _categoryService.CreateAsync(dto));

        _mockRepository.Verify(
            r => r.AddAsync(It.IsAny<Category>()),
            Times.Never);
    }

    // Test 6: Update existing category
    [Fact]
    public async Task UpdateAsync_ExistingCategory_ReturnsTrue()
    {
        // Arrange
        var category = new Category
        {
            CategoryId = 1,
            CategoryName = "Electronics",
            Description = "Old description"
        };

        var dto = new UpdateCategoryDto
        {
            CategoryName = "Computers",
            Description = "Computer products"
        };

        _mockRepository
            .Setup(r => r.GetByIdAsync(1))
            .ReturnsAsync(category);

        _mockRepository
            .Setup(r => r.GetAllAsync())
            .ReturnsAsync(new List<Category> { category });

        _mockRepository
            .Setup(r => r.UpdateAsync(category))
            .Returns(Task.CompletedTask);

        // Act
        var result = await _categoryService.UpdateAsync(1, dto);

        // Assert
        Assert.True(result);
        Assert.Equal("Computers", category.CategoryName);

        _mockRepository.Verify(
            r => r.UpdateAsync(category),
            Times.Once);
    }

    // Test 7: Update category that does not exist
    [Fact]
    public async Task UpdateAsync_InvalidId_ReturnsFalse()
    {
        // Arrange
        var dto = new UpdateCategoryDto
        {
            CategoryName = "Computers"
        };

        _mockRepository
            .Setup(r => r.GetByIdAsync(99))
            .ReturnsAsync((Category?)null);

        // Act
        var result = await _categoryService.UpdateAsync(99, dto);

        // Assert
        Assert.False(result);

        _mockRepository.Verify(
            r => r.UpdateAsync(It.IsAny<Category>()),
            Times.Never);
    }

    // Test 8: Delete existing category
    [Fact]
    public async Task DeleteAsync_ExistingId_ReturnsTrue()
    {
        // Arrange
        var category = new Category
        {
            CategoryId = 1,
            CategoryName = "Electronics"
        };

        _mockRepository
            .Setup(r => r.GetByIdAsync(1))
            .ReturnsAsync(category);

        _mockRepository
            .Setup(r => r.DeleteAsync(category))
            .Returns(Task.CompletedTask);

        // Act
        var result = await _categoryService.DeleteAsync(1);

        // Assert
        Assert.True(result);

        _mockRepository.Verify(
            r => r.DeleteAsync(category),
            Times.Once);
    }

    // Test 9: Delete category that does not exist
    [Fact]
    public async Task DeleteAsync_InvalidId_ReturnsFalse()
    {
        // Arrange
        _mockRepository
            .Setup(r => r.GetByIdAsync(99))
            .ReturnsAsync((Category?)null);

        // Act
        var result = await _categoryService.DeleteAsync(99);

        // Assert
        Assert.False(result);

        _mockRepository.Verify(
            r => r.DeleteAsync(It.IsAny<Category>()),
            Times.Never);
    }
}
