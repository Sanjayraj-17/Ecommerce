
using ECommerce.API.DTOs.Dashboard;

namespace ECommerce.API.Repositories.Interfaces;

public interface IDashboardRepository
{
    Task<DashboardSummaryDto> GetSummaryAsync();

    Task<List<SalesStatisticsDto>> GetSalesStatisticsAsync(
        int days);
}
