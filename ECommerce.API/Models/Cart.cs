
namespace ECommerce.API.Models;

public class Cart
{
    public int CartId { get; set; }

    // Foreign key
    public int UserId { get; set; }

    // Cart creation date
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Navigation properties
    public User? User { get; set; }

    public ICollection<CartItem> CartItems { get; set; } = new List<CartItem>();
}
