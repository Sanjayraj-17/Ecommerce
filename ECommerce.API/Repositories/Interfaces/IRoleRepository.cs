
using ECommerce.API.Models;

namespace ECommerce.API.Repositories.Interfaces;

public interface IRoleRepository
{
    Task<bool> ExistsByNameAsync(string roleName);

    Task AddAsync(Role role);
}
