
using ECommerce.API.DTOs.Auth;
using ECommerce.API.Models;
using ECommerce.API.Repositories.Interfaces;
using ECommerce.API.Services;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Configuration;
using Moq;
using Xunit;

namespace ECommerce.Tests.Service;

public class AuthServiceTests
{
    private readonly Mock<IUserRepository> _mockUserRepository;
    private readonly Mock<IRoleRepository> _mockRoleRepository;
    private readonly Mock<IPasswordHasher<User>> _mockPasswordHasher;
    private readonly IConfiguration _configuration;
    private readonly AuthService _authService;

    public AuthServiceTests()
    {
        _mockUserRepository = new Mock<IUserRepository>();
        _mockRoleRepository = new Mock<IRoleRepository>();
        _mockPasswordHasher = new Mock<IPasswordHasher<User>>();

        var settings = new Dictionary<string, string?>
        {
            ["Jwt:SecretKey"] =
                "ShopEase_Development_SecretKey_2026_Must_Be_At_Least_32_Characters",
            ["Jwt:Issuer"] = "ShopEase.API",
            ["Jwt:Audience"] = "ShopEase.Client",
            ["Jwt:ExpiryMinutes"] = "60"
        };

        _configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(settings)
            .Build();

        _authService = new AuthService(
            _mockUserRepository.Object,
            _mockRoleRepository.Object,
            _mockPasswordHasher.Object,
            _configuration
        );
    }

    // Test 1: Successful registration
    [Fact]
    public async Task RegisterAsync_ValidDetails_ReturnsAuthResponse()
    {
        // Arrange
        var customerRole = new Role
        {
            RoleId = 2,
            RoleName = "Customer"
        };

        _mockUserRepository
            .Setup(r => r.ExistsByEmailAsync("test@example.com"))
            .ReturnsAsync(false);

        _mockRoleRepository
            .Setup(r => r.GetByNameAsync("Customer"))
            .ReturnsAsync(customerRole);

        _mockPasswordHasher
            .Setup(p => p.HashPassword(
                It.IsAny<User>(),
                "Password@123"))
            .Returns("hashed-password");

        _mockUserRepository
            .Setup(r => r.AddAsync(It.IsAny<User>()))
            .Callback<User>(user => user.UserId = 1)
            .Returns(Task.CompletedTask);

        var dto = new RegisterDto
        {
            FullName = "Test User",
            Email = "test@example.com",
            Password = "Password@123"
        };

        // Act
        var result = await _authService.RegisterAsync(dto);

        // Assert
        Assert.NotNull(result);
        Assert.Equal("test@example.com", result.Email);
        Assert.Equal("Customer", result.Role);
        Assert.NotEmpty(result.Token);

        _mockUserRepository.Verify(
            r => r.AddAsync(It.IsAny<User>()),
            Times.Once);
    }

    // Test 2: Duplicate email
    [Fact]
    public async Task RegisterAsync_DuplicateEmail_ReturnsNull()
    {
        // Arrange
        _mockUserRepository
            .Setup(r => r.ExistsByEmailAsync("test@example.com"))
            .ReturnsAsync(true);

        var dto = new RegisterDto
        {
            FullName = "Test User",
            Email = "test@example.com",
            Password = "Password@123"
        };

        // Act
        var result = await _authService.RegisterAsync(dto);

        // Assert
        Assert.Null(result);

        _mockUserRepository.Verify(
            r => r.AddAsync(It.IsAny<User>()),
            Times.Never);
    }

    // Test 3: Customer role does not exist
    [Fact]
    public async Task RegisterAsync_CustomerRoleMissing_ThrowsException()
    {
        // Arrange
        _mockUserRepository
            .Setup(r => r.ExistsByEmailAsync("test@example.com"))
            .ReturnsAsync(false);

        _mockRoleRepository
            .Setup(r => r.GetByNameAsync("Customer"))
            .ReturnsAsync((Role?)null);

        var dto = new RegisterDto
        {
            FullName = "Test User",
            Email = "test@example.com",
            Password = "Password@123"
        };

        // Act and Assert
        await Assert.ThrowsAsync<InvalidOperationException>(
            () => _authService.RegisterAsync(dto));

        _mockUserRepository.Verify(
            r => r.AddAsync(It.IsAny<User>()),
            Times.Never);
    }

    // Test 4: Successful login
    [Fact]
    public async Task LoginAsync_ValidCredentials_ReturnsAuthResponse()
    {
        // Arrange
        var user = new User
        {
            UserId = 1,
            FullName = "Test User",
            Email = "test@example.com",
            PasswordHash = "hashed-password",
            RoleId = 2,
            Role = new Role
            {
                RoleId = 2,
                RoleName = "Customer"
            },
            IsActive = true
        };

        _mockUserRepository
            .Setup(r => r.GetByEmailAsync("test@example.com"))
            .ReturnsAsync(user);

        _mockPasswordHasher
            .Setup(p => p.VerifyHashedPassword(
                user,
                "hashed-password",
                "Password@123"))
            .Returns(PasswordVerificationResult.Success);

        var dto = new LoginDto
        {
            Email = "test@example.com",
            Password = "Password@123"
        };

        // Act
        var result = await _authService.LoginAsync(dto);

        // Assert
        Assert.NotNull(result);
        Assert.Equal("test@example.com", result.Email);
        Assert.Equal("Customer", result.Role);
        Assert.NotEmpty(result.Token);
    }

    // Test 5: Incorrect password
    [Fact]
    public async Task LoginAsync_WrongPassword_ReturnsNull()
    {
        // Arrange
        var user = new User
        {
            UserId = 1,
            Email = "test@example.com",
            PasswordHash = "hashed-password",
            IsActive = true,
            Role = new Role
            {
                RoleName = "Customer"
            }
        };

        _mockUserRepository
            .Setup(r => r.GetByEmailAsync("test@example.com"))
            .ReturnsAsync(user);

        _mockPasswordHasher
            .Setup(p => p.VerifyHashedPassword(
                user,
                "hashed-password",
                "WrongPassword"))
            .Returns(PasswordVerificationResult.Failed);

        var dto = new LoginDto
        {
            Email = "test@example.com",
            Password = "WrongPassword"
        };

        // Act
        var result = await _authService.LoginAsync(dto);

        // Assert
        Assert.Null(result);
    }

    // Test 6: Inactive user
    [Fact]
    public async Task LoginAsync_InactiveUser_ReturnsNull()
    {
        // Arrange
        var user = new User
        {
            UserId = 1,
            Email = "test@example.com",
            PasswordHash = "hashed-password",
            IsActive = false
        };

        _mockUserRepository
            .Setup(r => r.GetByEmailAsync("test@example.com"))
            .ReturnsAsync(user);

        // Act
        var result = await _authService.LoginAsync(
            new LoginDto
            {
                Email = "test@example.com",
                Password = "Password@123"
            });

        // Assert
        Assert.Null(result);

        _mockPasswordHasher.Verify(
            p => p.VerifyHashedPassword(
                It.IsAny<User>(),
                It.IsAny<string>(),
                It.IsAny<string>()),
            Times.Never);
    }
}
