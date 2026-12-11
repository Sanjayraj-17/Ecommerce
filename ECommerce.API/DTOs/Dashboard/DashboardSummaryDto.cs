
namespace ECommerce.API.DTOs.Dashboard;

public class DashboardSummaryDto
{
    public int TotalProducts { get; set; }

    public int TotalOrders { get; set; }

    public int TotalCustomers { get; set; }

    public decimal TotalRevenue { get; set; }

    public int LowStockProducts { get; set; }

    public int OutOfStockProducts { get; set; }
}
