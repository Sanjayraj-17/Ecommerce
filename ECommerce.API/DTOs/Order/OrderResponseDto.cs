namespace ECommerce.API.DTOs.Order;

public class OrderResponseDto
{
    public int OrderId { get; set; }

    public DateTime OrderDate { get; set; }

    public decimal TotalAmount { get; set; }

    public string OrderStatus { get; set; } = string.Empty;

    public string ShippingAddress { get; set; } = string.Empty;

    public string PaymentMethod { get; set; } = string.Empty;

    public string PaymentStatus { get; set; } = string.Empty;

    public List<OrderItemResponseDto> Items { get; set; }
        = new List<OrderItemResponseDto>();
}