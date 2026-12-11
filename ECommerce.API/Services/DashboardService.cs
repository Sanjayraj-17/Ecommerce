
using ECommerce.API.DTOs.Dashboard;
using ECommerce.API.Repositories.Interfaces;
using ECommerce.API.Services.Interfaces;

namespace ECommerce.API.Services;

public class DashboardService : IDashboardService
{
    private readonly IDashboardRepository _repository;

    public DashboardService(IDashboardRepository repository)
    {
        _repository = repository;
    }

    public async Task<DashboardSummaryDto> GetSummaryAsync()
    {
        return await _repository.GetSummaryAsync();
    }

    public async Task<List<SalesStatisticsDto>> GetSalesStatisticsAsync(
        int days)
    {
        if (days <= 0 || days > 365)
        {
            throw new ArgumentException(
                "Days must be between 1 and 365.");
        }

        return await _repository.GetSalesStatisticsAsync(days);
    }
}
