
using ECommerce.API.DTOs.Dashboard;

namespace ECommerce.API.Services.Interfaces;

public interface IDashboardService
{
    Task<DashboardSummaryDto> GetSummaryAsync();

    Task<List<SalesStatisticsDto>> GetSalesStatisticsAsync(
        int days);
}
