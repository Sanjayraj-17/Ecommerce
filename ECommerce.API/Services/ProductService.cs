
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
        // 1. Validate product details
        if (string.IsNullOrWhiteSpace(product.ProductName) ||
            product.Price <= 0 ||
            product.StockQuantity < 0)
        {
            return false;
        }

        // 2. Validate category if one is provided
        if (product.CategoryId.HasValue)
        {
            var category = await _categoryRepository
                .GetByIdAsync(product.CategoryId.Value);

            if (category == null)
                return false;
        }

        // 3. Create Inventory for the new product
        product.Inventory = new Inventory
        {
            AvailableStock = product.StockQuantity,
            ReorderLevel = 5,
            LastUpdated = DateTime.UtcNow
        };

        // 4. Save product and its related Inventory
        await _repository.AddAsync(product);

        return true;
    }

    public async Task<bool> UpdateAsync(int id, Product product)
    {
        // 1. Find existing product
        var existingProduct = await _repository.GetByIdAsync(id);

        if (existingProduct == null)
            return false;

        // 2. Validate product details
        if (string.IsNullOrWhiteSpace(product.ProductName) ||
            product.Price <= 0 ||
            product.StockQuantity < 0)
        {
            return false;
        }

        // 3. Validate category if one is provided
        if (product.CategoryId.HasValue)
        {
            var category = await _categoryRepository
                .GetByIdAsync(product.CategoryId.Value);

            if (category == null)
                return false;
        }

        // 4. Update product details
        existingProduct.ProductName = product.ProductName;
        existingProduct.Description = product.Description;
        existingProduct.Price = product.Price;
        existingProduct.StockQuantity = product.StockQuantity;
        existingProduct.ImageUrl = product.ImageUrl;
        existingProduct.IsActive = product.IsActive;
        existingProduct.CategoryId = product.CategoryId;

        // 5. Keep Product and Inventory stock synchronized
        if (existingProduct.Inventory == null)
        {
            existingProduct.Inventory = new Inventory
            {
                AvailableStock = product.StockQuantity,
                ReorderLevel = 5,
                LastUpdated = DateTime.UtcNow
            };
        }
        else if (existingProduct.Inventory.AvailableStock != product.StockQuantity)
        {
            existingProduct.Inventory.AvailableStock = product.StockQuantity;
            existingProduct.Inventory.LastUpdated = DateTime.UtcNow;
        }

        // 6. Save changes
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
