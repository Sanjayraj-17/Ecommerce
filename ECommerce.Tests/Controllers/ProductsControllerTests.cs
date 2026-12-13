using ECommerce.API.Controllers;
using ECommerce.API.Models;
using ECommerce.API.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Moq;
using System.Security.Claims;
using Xunit;

namespace ECommerce.Tests.Controllers;

public class ProductsControllerTests
{
    private readonly Mock<IProductService> _mockProductService;
    private readonly ProductsController _controller;

    public ProductsControllerTests()
    {
        _mockProductService = new Mock<IProductService>();
        _controller = new ProductsController(_mockProductService.Object);
    }

    private void SetUserRole(string? role)
    {
        var claims = role == null
            ? new List<Claim>()
            : new List<Claim> { new Claim(ClaimTypes.Role, role) };

        var identity = new ClaimsIdentity(claims, role == null ? null : "TestAuth");
        _controller.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext
            {
                User = new ClaimsPrincipal(identity)
            }
        };
    }

    [Fact]
    public async Task GetAll_NonAdmin_ReturnsOnlyActiveProducts()
    {
        // Arrange
        SetUserRole("Customer");
        var products = new List<Product>
        {
            new Product { ProductId = 1, ProductName = "Active Mouse", IsActive = true },
            new Product { ProductId = 2, ProductName = "Hidden Keyboard", IsActive = false }
        };

        _mockProductService
            .Setup(s => s.GetAllAsync())
            .ReturnsAsync(products);

        // Act
        var result = await _controller.GetAll() as OkObjectResult;

        // Assert
        Assert.NotNull(result);
        var returned = Assert.IsType<List<Product>>(result!.Value);
        Assert.Single(returned);
        Assert.Equal("Active Mouse", returned[0].ProductName);
    }

    [Fact]
    public async Task GetAll_Admin_ReturnsAllProductsIncludingInactive()
    {
        // Arrange
        SetUserRole("Admin");
        var products = new List<Product>
        {
            new Product { ProductId = 1, ProductName = "Active Mouse", IsActive = true },
            new Product { ProductId = 2, ProductName = "Hidden Keyboard", IsActive = false }
        };

        _mockProductService
            .Setup(s => s.GetAllAsync())
            .ReturnsAsync(products);

        // Act
        var result = await _controller.GetAll() as OkObjectResult;

        // Assert
        Assert.NotNull(result);
        var returned = Assert.IsType<List<Product>>(result!.Value);
        Assert.Equal(2, returned.Count);
    }

    [Fact]
    public void AdminEndpoints_HaveAuthorizeAdminAttribute()
    {
        var createAttr = typeof(ProductsController)
            .GetMethod(nameof(ProductsController.Create))!
            .GetCustomAttributes(typeof(AuthorizeAttribute), false)
            .Cast<AuthorizeAttribute>()
            .SingleOrDefault();

        var updateAttr = typeof(ProductsController)
            .GetMethod(nameof(ProductsController.Update))!
            .GetCustomAttributes(typeof(AuthorizeAttribute), false)
            .Cast<AuthorizeAttribute>()
            .SingleOrDefault();

        var deleteAttr = typeof(ProductsController)
            .GetMethod(nameof(ProductsController.Delete))!
            .GetCustomAttributes(typeof(AuthorizeAttribute), false)
            .Cast<AuthorizeAttribute>()
            .SingleOrDefault();

        Assert.Equal("Admin", createAttr?.Roles);
        Assert.Equal("Admin", updateAttr?.Roles);
        Assert.Equal("Admin", deleteAttr?.Roles);
    }

    [Fact]
    public async Task Delete_ReferencedProduct_ReturnsConflict()
    {
        // Arrange
        _mockProductService
            .Setup(s => s.DeleteAsync(1))
            .ThrowsAsync(new InvalidOperationException(
                "Cannot delete product because it is referenced by existing orders or cart items."));

        // Act
        var result = await _controller.Delete(1);

        // Assert
        var conflict = Assert.IsType<ConflictObjectResult>(result);
        Assert.Contains("referenced", conflict.Value?.ToString());
    }

    [Fact]
    public async Task GetById_NonAdmin_InactiveProduct_ReturnsNotFound()
    {
        SetUserRole("Customer");
        _mockProductService
            .Setup(s => s.GetByIdAsync(2))
            .ReturnsAsync(new Product { ProductId = 2, ProductName = "Hidden", IsActive = false });

        var result = await _controller.GetById(2);

        Assert.IsType<NotFoundObjectResult>(result);
    }

    [Fact]
    public async Task GetById_Admin_InactiveProduct_ReturnsOk()
    {
        SetUserRole("Admin");
        _mockProductService
            .Setup(s => s.GetByIdAsync(2))
            .ReturnsAsync(new Product { ProductId = 2, ProductName = "Hidden", IsActive = false });

        var result = await _controller.GetById(2) as OkObjectResult;

        Assert.NotNull(result);
        var returned = Assert.IsType<Product>(result!.Value);
        Assert.Equal("Hidden", returned.ProductName);
    }

    [Fact]
    public async Task GetById_Customer_ActiveProduct_ReturnsOk()
    {
        SetUserRole("Customer");
        _mockProductService
            .Setup(s => s.GetByIdAsync(1))
            .ReturnsAsync(new Product { ProductId = 1, ProductName = "Visible", IsActive = true });

        var result = await _controller.GetById(1) as OkObjectResult;

        Assert.NotNull(result);
        var returned = Assert.IsType<Product>(result!.Value);
        Assert.Equal("Visible", returned.ProductName);
    }
}
