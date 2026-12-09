
namespace ECommerce.API.Models;

public class CartItem
{
    public int CartItemId { get; set; }

    // Foreign keys
    public int CartId { get; set; }

    public int ProductId { get; set; }

    // Number of products added
    public int Quantity { get; set; }

    // Navigation properties
    public Cart? Cart { get; set; }

    public Product? Product { get; set; }
}
