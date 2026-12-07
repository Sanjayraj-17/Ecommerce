
namespace ECommerce.API.Models;

public class Role
{
    public int RoleId { get; set; }

    public string RoleName { get; set; } = string.Empty;

    // One role can have many users
    public ICollection<User> Users { get; set; } = new List<User>();
}
