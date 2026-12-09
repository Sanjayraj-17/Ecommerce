
using ECommerce.API.DTOs.Cart;

namespace ECommerce.API.Services.Interfaces;

public interface ICartService
{
    Task<CartResponseDto> GetCartAsync(int userId);

    Task<CartResponseDto> AddToCartAsync(int userId, AddToCartDto dto);

    Task<CartResponseDto> UpdateCartItemAsync(int userId, int cartItemId, UpdateCartItemDto dto);

    Task<CartResponseDto> RemoveCartItemAsync(int userId, int cartItemId);
}
