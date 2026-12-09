
using ECommerce.API.Models;

namespace ECommerce.API.Repositories.Interfaces;

public interface ICartRepository
{
    Task<Cart?> GetByUserIdAsync(int userId);

    Task AddAsync(Cart cart);

    Task<CartItem?> GetCartItemAsync(int cartId, int productId);

    Task AddCartItemAsync(CartItem cartItem);

    Task UpdateCartItemAsync(CartItem cartItem);

    Task RemoveCartItemAsync(CartItem cartItem);
}
