namespace ECommerce.API.Models;

public class User
{
    public int UserId { get; set; }

    public string FullName { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    public string PasswordHash { get; set; } = string.Empty;

    public int RoleId { get; set; }

    public bool IsActive { get; set; } = true;

    public DateTime CreatedAt { get; set; }

    // Foreign key relationship
    public Role? Role { get; set; }

    public Cart? Cart { get; set; }

    // One user can have many orders
    public ICollection<Order> Orders { get; set; } = new List<Order>();
}