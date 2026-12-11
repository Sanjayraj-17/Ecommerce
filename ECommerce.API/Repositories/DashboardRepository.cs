
using ECommerce.API.Data;
using ECommerce.API.DTOs.Dashboard;
using ECommerce.API.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace ECommerce.API.Repositories;

public class DashboardRepository : IDashboardRepository
{
    private readonly ECommerceDbContext _context;

    public DashboardRepository(ECommerceDbContext context)
    {
        _context = context;
    }

    // Get all dashboard summary values
    public async Task<DashboardSummaryDto> GetSummaryAsync()
    {
        return new DashboardSummaryDto
        {
            TotalProducts = await _context.Products.CountAsync(),

            TotalOrders = await _context.Orders.CountAsync(),

            TotalCustomers = await _context.Users
                .CountAsync(u => u.Role!.RoleName == "Customer"),

            TotalRevenue = await _context.Orders
                .Where(o => o.OrderStatus != "Cancelled")
                .SumAsync(o => (decimal?)o.TotalAmount) ?? 0,

            LowStockProducts = await _context.Inventories
                .CountAsync(i =>
                    i.AvailableStock > 0 &&
                    i.AvailableStock <= i.ReorderLevel),

            OutOfStockProducts = await _context.Inventories
                .CountAsync(i => i.AvailableStock == 0)
        };
    }

    // Get sales statistics for the requested number of days
    public async Task<List<SalesStatisticsDto>> GetSalesStatisticsAsync(
        int days)
    {
        var startDate = DateTime.UtcNow.Date.AddDays(-(days - 1));

        return await _context.Orders
            .Where(o =>
                o.OrderDate >= startDate &&
                o.OrderStatus != "Cancelled")
            .GroupBy(o => o.OrderDate.Date)
            .Select(group => new SalesStatisticsDto
            {
                Date = group.Key,
                TotalSales = group.Sum(o => o.TotalAmount),
                TotalOrders = group.Count()
            })
            .OrderBy(s => s.Date)
            .ToListAsync();
    }
}
