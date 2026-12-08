using ECommerce.API.Models;

namespace ECommerce.API.Repositories.Interfaces;

public interface IUserRepository
{
    Task<bool> ExistsByEmailAsync(string email);

    Task<User?> GetByEmailAsync(string email);

    Task AddAsync(User user);
}