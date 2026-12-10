using System.ComponentModel.DataAnnotations;

namespace ECommerce.API.DTOs.Order;

public class CreateOrderDto
{
    [Required(ErrorMessage = "Shipping address is required.")]
    [StringLength(500, MinimumLength = 10)]
    public string ShippingAddress { get; set; } = string.Empty;

    [Required(ErrorMessage = "Payment method is required.")]
    public string PaymentMethod { get; set; } = string.Empty;
}