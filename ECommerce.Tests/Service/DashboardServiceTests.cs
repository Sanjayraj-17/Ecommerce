
using ECommerce.API.DTOs.Dashboard;
using ECommerce.API.Repositories.Interfaces;
using ECommerce.API.Services;
using Moq;
using Xunit;

namespace ECommerce.Tests.Service;

public class DashboardServiceTests
{
    private readonly Mock<IDashboardRepository> _mockRepository;
    private readonly DashboardService _dashboardService;

    public DashboardServiceTests()
    {
        _mockRepository = new Mock<IDashboardRepository>();

        _dashboardService = new DashboardService(
            _mockRepository.Object);
    }

    // Test 1: Get dashboard summary
    [Fact]
    public async Task GetSummaryAsync_ReturnsDashboardSummary()
    {
        // Arrange
        var summary = new DashboardSummaryDto
        {
            TotalProducts = 10,
            TotalOrders = 20,
            TotalCustomers = 15,
            TotalRevenue = 50000,
            LowStockProducts = 3,
            OutOfStockProducts = 2
        };

        _mockRepository
            .Setup(r => r.GetSummaryAsync())
            .ReturnsAsync(summary);

        // Act
        var result = await _dashboardService.GetSummaryAsync();

        // Assert
        Assert.Equal(10, result.TotalProducts);
        Assert.Equal(20, result.TotalOrders);
        Assert.Equal(15, result.TotalCustomers);
        Assert.Equal(50000, result.TotalRevenue);
        Assert.Equal(3, result.LowStockProducts);
        Assert.Equal(2, result.OutOfStockProducts);
    }

    // Test 2: Get sales statistics for 7 days
    [Fact]
    public async Task GetSalesStatisticsAsync_SevenDays_ReturnsStatistics()
    {
        // Arrange
        var statistics = new List<SalesStatisticsDto>
        {
            new SalesStatisticsDto
            {
                Date = DateTime.UtcNow.Date,
                TotalSales = 5000,
                TotalOrders = 4
            }
        };

        _mockRepository
            .Setup(r => r.GetSalesStatisticsAsync(7))
            .ReturnsAsync(statistics);

        // Act
        var result =
            await _dashboardService.GetSalesStatisticsAsync(7);

        // Assert
        Assert.Single(result);
        Assert.Equal(5000, result[0].TotalSales);
        Assert.Equal(4, result[0].TotalOrders);

        _mockRepository.Verify(
            r => r.GetSalesStatisticsAsync(7),
            Times.Once);
    }

    // Test 3: Get sales statistics for 30 days
    [Fact]
    public async Task GetSalesStatisticsAsync_ThirtyDays_ReturnsStatistics()
    {
        // Arrange
        _mockRepository
            .Setup(r => r.GetSalesStatisticsAsync(30))
            .ReturnsAsync(new List<SalesStatisticsDto>());

        // Act
        var result =
            await _dashboardService.GetSalesStatisticsAsync(30);

        // Assert
        Assert.Empty(result);
    }

    // Test 4: Reject zero days
    [Fact]
    public async Task GetSalesStatisticsAsync_ZeroDays_ThrowsException()
    {
        // Act & Assert
        var exception =
            await Assert.ThrowsAsync<ArgumentException>(
                () => _dashboardService.GetSalesStatisticsAsync(0));

        Assert.Equal(
            "Days must be between 1 and 365.",
            exception.Message);

        _mockRepository.Verify(
            r => r.GetSalesStatisticsAsync(It.IsAny<int>()),
            Times.Never);
    }

    // Test 5: Reject negative days
    [Fact]
    public async Task GetSalesStatisticsAsync_NegativeDays_ThrowsException()
    {
        // Act & Assert
        await Assert.ThrowsAsync<ArgumentException>(
            () => _dashboardService.GetSalesStatisticsAsync(-5));

        _mockRepository.Verify(
            r => r.GetSalesStatisticsAsync(It.IsAny<int>()),
            Times.Never);
    }

    // Test 6: Reject more than 365 days
    [Fact]
    public async Task GetSalesStatisticsAsync_MoreThan365Days_ThrowsException()
    {
        // Act & Assert
        await Assert.ThrowsAsync<ArgumentException>(
            () => _dashboardService.GetSalesStatisticsAsync(400));

        _mockRepository.Verify(
            r => r.GetSalesStatisticsAsync(It.IsAny<int>()),
            Times.Never);
    }
}
