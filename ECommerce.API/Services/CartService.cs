
using ECommerce.API.DTOs.Cart;
using ECommerce.API.Models;
using ECommerce.API.Repositories.Interfaces;
using ECommerce.API.Services.Interfaces;

namespace ECommerce.API.Services;

public class CartService : ICartService
{
    private readonly ICartRepository _cartRepository;
    private readonly IProductRepository _productRepository;

    public CartService(
        ICartRepository cartRepository,
        IProductRepository productRepository)
    {
        _cartRepository = cartRepository;
        _productRepository = productRepository;
    }

    public async Task<CartResponseDto> GetCartAsync(int userId)
    {
        var cart = await _cartRepository.GetByUserIdAsync(userId);

        if (cart == null)
        {
            return new CartResponseDto
            {
                UserId = userId
            };
        }

        return MapToCartResponse(cart);
    }

    public async Task<CartResponseDto> AddToCartAsync(
        int userId,
        AddToCartDto dto)
    {
        // 1. Find the product
        var product = await _productRepository.GetByIdAsync(dto.ProductId);

        if (product == null || !product.IsActive)
            throw new InvalidOperationException("Product is unavailable.");

        if (product.Inventory == null)
            throw new InvalidOperationException("Product inventory is unavailable.");

        // 2. Validate requested quantity against Inventory
        if (dto.Quantity < 1 ||
            dto.Quantity > product.Inventory.AvailableStock)
        {
            throw new InvalidOperationException("Insufficient product stock.");
        }

        // 3. Find the user's cart or create a new one
        var cart = await _cartRepository.GetByUserIdAsync(userId);

        if (cart == null)
        {
            cart = new Cart
            {
                UserId = userId
            };

            await _cartRepository.AddAsync(cart);
        }

        // 4. Check whether this product already exists in the cart
        var existingItem = await _cartRepository.GetCartItemAsync(
            cart.CartId,
            dto.ProductId);

        if (existingItem != null)
        {
            int newQuantity = existingItem.Quantity + dto.Quantity;

            if (newQuantity > product.Inventory.AvailableStock)
                throw new InvalidOperationException("Insufficient product stock.");

            existingItem.Quantity = newQuantity;

            await _cartRepository.UpdateCartItemAsync(existingItem);
        }
        else
        {
            var cartItem = new CartItem
            {
                CartId = cart.CartId,
                ProductId = dto.ProductId,
                Quantity = dto.Quantity
            };

            await _cartRepository.AddCartItemAsync(cartItem);
        }

        // 5. Return the updated cart
        var updatedCart = await _cartRepository.GetByUserIdAsync(userId);

        return MapToCartResponse(updatedCart!);
    }

    public async Task<CartResponseDto> UpdateCartItemAsync(
        int userId,
        int cartItemId,
        UpdateCartItemDto dto)
    {
        var cart = await _cartRepository.GetByUserIdAsync(userId);

        if (cart == null)
            throw new InvalidOperationException("Cart not found.");

        var item = cart.CartItems
            .FirstOrDefault(ci => ci.CartItemId == cartItemId);

        if (item == null || item.Product == null)
            throw new InvalidOperationException("Cart item not found.");

        if (item.Product.Inventory == null)
            throw new InvalidOperationException("Product inventory is unavailable.");

        if (dto.Quantity < 1 ||
            dto.Quantity > item.Product.Inventory.AvailableStock)
        {
            throw new InvalidOperationException("Insufficient product stock.");
        }

        item.Quantity = dto.Quantity;

        await _cartRepository.UpdateCartItemAsync(item);

        var updatedCart = await _cartRepository.GetByUserIdAsync(userId);

        return MapToCartResponse(updatedCart!);
    }

    public async Task<CartResponseDto> RemoveCartItemAsync(
        int userId,
        int cartItemId)
    {
        var cart = await _cartRepository.GetByUserIdAsync(userId);

        if (cart == null)
            throw new InvalidOperationException("Cart not found.");

        var item = cart.CartItems
            .FirstOrDefault(ci => ci.CartItemId == cartItemId);

        if (item == null)
            throw new InvalidOperationException("Cart item not found.");

        await _cartRepository.RemoveCartItemAsync(item);

        var updatedCart = await _cartRepository.GetByUserIdAsync(userId);

        return updatedCart == null
            ? new CartResponseDto { UserId = userId }
            : MapToCartResponse(updatedCart);
    }

    private static CartResponseDto MapToCartResponse(Cart cart)
    {
        var items = cart.CartItems.Select(item =>
            new CartItemResponseDto
            {
                CartItemId = item.CartItemId,
                ProductId = item.ProductId,
                ProductName = item.Product?.ProductName ?? string.Empty,
                Price = item.Product?.Price ?? 0,
                Quantity = item.Quantity,
                Subtotal = (item.Product?.Price ?? 0) * item.Quantity,
                ImageUrl = item.Product?.ImageUrl
            }).ToList();

        return new CartResponseDto
        {
            CartId = cart.CartId,
            UserId = cart.UserId,
            Items = items,
            TotalAmount = items.Sum(item => item.Subtotal),
            TotalItems = items.Sum(item => item.Quantity)
        };
    }
}
