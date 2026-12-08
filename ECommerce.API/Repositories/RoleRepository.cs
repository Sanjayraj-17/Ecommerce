
using ECommerce.API.Data;
using ECommerce.API.Models;
using ECommerce.API.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace ECommerce.API.Repositories;

public class RoleRepository : IRoleRepository
{
    private readonly ECommerceDbContext _context;

    public RoleRepository(ECommerceDbContext context)
    {
        _context = context;
    }

    public async Task<bool> ExistsByNameAsync(string roleName)
    {
        return await _context.Roles
            .AnyAsync(r => r.RoleName == roleName);
    }

    public async Task AddAsync(Role role)
    {
        await _context.Roles.AddAsync(role);
        await _context.SaveChangesAsync();
    }
    // Find a role using its name
    public async Task<Role?> GetByNameAsync(string roleName)
    {
        return await _context.Roles
            .FirstOrDefaultAsync(r =>
                r.RoleName.ToLower() == roleName.ToLower());
    }
}
