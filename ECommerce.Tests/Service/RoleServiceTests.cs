
using ECommerce.API.Models;
using ECommerce.API.Services;
using ECommerce.API.Repositories.Interfaces;
using Moq;
using Xunit;

namespace ECommerce.Tests.Service;

public class RoleServiceTests
{
    private readonly Mock<IRoleRepository> _mockRepository;
    private readonly RoleService _roleService;

    public RoleServiceTests()
    {
        _mockRepository = new Mock<IRoleRepository>();

        _roleService = new RoleService(
            _mockRepository.Object);
    }

    // Test 1: Valid role creation
    [Fact]
    public async Task CreateRoleAsync_ValidRole_ReturnsTrue()
    {
        // Arrange
        _mockRepository
            .Setup(r => r.ExistsByNameAsync("Admin"))
            .ReturnsAsync(false);

        // Act
        bool result =
            await _roleService.CreateRoleAsync("Admin");

        // Assert
        Assert.True(result);

        _mockRepository.Verify(
            r => r.AddAsync(
                It.Is<Role>(role => role.RoleName == "Admin")),
            Times.Once);
    }

    // Test 2: Duplicate role
    [Fact]
    public async Task CreateRoleAsync_DuplicateRole_ReturnsFalse()
    {
        // Arrange
        _mockRepository
            .Setup(r => r.ExistsByNameAsync("Admin"))
            .ReturnsAsync(true);

        // Act
        bool result =
            await _roleService.CreateRoleAsync("Admin");

        // Assert
        Assert.False(result);

        _mockRepository.Verify(
            r => r.AddAsync(It.IsAny<Role>()),
            Times.Never);
    }

    // Test 3: Empty role name
    [Fact]
    public async Task CreateRoleAsync_EmptyName_ReturnsFalse()
    {
        // Act
        bool result =
            await _roleService.CreateRoleAsync("");

        // Assert
        Assert.False(result);

        _mockRepository.Verify(
            r => r.ExistsByNameAsync(It.IsAny<string>()),
            Times.Never);

        _mockRepository.Verify(
            r => r.AddAsync(It.IsAny<Role>()),
            Times.Never);
    }
}
