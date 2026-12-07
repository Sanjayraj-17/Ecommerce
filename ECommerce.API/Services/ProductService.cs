
using ECommerce.API.Models;
using ECommerce.API.Repositories.Interfaces;
using ECommerce.API.Services.Interfaces;

namespace ECommerce.API.Services;

public class ProductService : IProductService
{
    private readonly IProductRepository _repository;
    private readonly ICategoryRepository _categoryRepository;

    public ProductService(
        IProductRepository repository,
        ICategoryRepository categoryRepository)
    {
        _repository = repository;
        _categoryRepository = categoryRepository;
    }

    public async Task<List<Product>> GetAllAsync()
    {
        return await _repository.GetAllAsync();
    }

    public async Task<Product?> GetByIdAsync(int id)
    {
        return await _repository.GetByIdAsync(id);
    }

    public async Task<bool> AddAsync(Product product)
    {
        if (string.IsNullOrWhiteSpace(product.ProductName) ||
            product.Price <= 0 ||
            product.StockQuantity < 0)
        {
            return false;
        }

        // Validate category if one is provided
        if (product.CategoryId.HasValue)
        {
            var category = await _categoryRepository
                .GetByIdAsync(product.CategoryId.Value);

            if (category == null)
                return false;
        }

        await _repository.AddAsync(product);
        return true;
    }

    public async Task<bool> UpdateAsync(int id, Product product)
    {
        var existingProduct = await _repository.GetByIdAsync(id);

        if (existingProduct == null)
            return false;

        if (string.IsNullOrWhiteSpace(product.ProductName) ||
            product.Price <= 0 ||
            product.StockQuantity < 0)
        {
            return false;
        }

        // Validate category if one is provided
        if (product.CategoryId.HasValue)
        {
            var category = await _categoryRepository
                .GetByIdAsync(product.CategoryId.Value);

            if (category == null)
                return false;
        }

        existingProduct.ProductName = product.ProductName;
        existingProduct.Description = product.Description;
        existingProduct.Price = product.Price;
        existingProduct.StockQuantity = product.StockQuantity;
        existingProduct.ImageUrl = product.ImageUrl;
        existingProduct.IsActive = product.IsActive;
        existingProduct.CategoryId = product.CategoryId;

        await _repository.UpdateAsync(existingProduct);
        return true;
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var product = await _repository.GetByIdAsync(id);

        if (product == null)
            return false;

        await _repository.DeleteAsync(product);
        return true;
    }
}
