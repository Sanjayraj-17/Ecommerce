
using ECommerce.API.Models;
using ECommerce.API.Repositories.Interfaces;

namespace ECommerce.API.Services;

public class RoleService
{
    private readonly IRoleRepository _roleRepository;

    public RoleService(IRoleRepository roleRepository)
    {
        _roleRepository = roleRepository;
    }

    public async Task<bool> CreateRoleAsync(string roleName)
    {
        // Validate role name
        if (string.IsNullOrWhiteSpace(roleName))
        {
            return false;
        }

        // Check whether role already exists
        string cleanedName = roleName.Trim();

        bool alreadyExists =
            await _roleRepository.ExistsByNameAsync(cleanedName);

        if (alreadyExists)
        {
            return false;
        }

        // Create new role
        var role = new Role
        {
            RoleName = cleanedName
        };

        await _roleRepository.AddAsync(role);

        return true;
    }
}
