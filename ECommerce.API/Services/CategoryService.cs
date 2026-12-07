
using ECommerce.API.DTOs.Category;
using ECommerce.API.Models;
using ECommerce.API.Repositories.Interfaces;
using ECommerce.API.Services.Interfaces;

namespace ECommerce.API.Services;

public class CategoryService : ICategoryService
{
    private readonly ICategoryRepository _repository;

    public CategoryService(ICategoryRepository repository)
    {
        _repository = repository;
    }

    // Get all categories
    public async Task<List<CategoryResponseDto>> GetAllAsync()
    {
        var categories = await _repository.GetAllAsync();

        return categories.Select(c => new CategoryResponseDto
        {
            CategoryId = c.CategoryId,
            CategoryName = c.CategoryName,
            Description = c.Description
        }).ToList();
    }

    // Get category by ID
    public async Task<CategoryResponseDto?> GetByIdAsync(int id)
    {
        var category = await _repository.GetByIdAsync(id);

        if (category == null)
            return null;

        return new CategoryResponseDto
        {
            CategoryId = category.CategoryId,
            CategoryName = category.CategoryName,
            Description = category.Description
        };
    }

    // Create category
    public async Task<CategoryResponseDto> CreateAsync(
        CreateCategoryDto dto)
    {
        var categoryName = dto.CategoryName.Trim();

        var categories = await _repository.GetAllAsync();

        bool exists = categories.Any(c =>
            c.CategoryName.Equals(
                categoryName,
                StringComparison.OrdinalIgnoreCase));

        if (exists)
            throw new InvalidOperationException(
                "Category already exists.");

        var category = new Category
        {
            CategoryName = categoryName,
            Description = dto.Description?.Trim()
        };

        await _repository.AddAsync(category);

        return new CategoryResponseDto
        {
            CategoryId = category.CategoryId,
            CategoryName = category.CategoryName,
            Description = category.Description
        };
    }

    // Update category
    public async Task<bool> UpdateAsync(
        int id,
        UpdateCategoryDto dto)
    {
        var category = await _repository.GetByIdAsync(id);

        if (category == null)
            return false;

        var categoryName = dto.CategoryName.Trim();

        var categories = await _repository.GetAllAsync();

        bool exists = categories.Any(c =>
            c.CategoryId != id &&
            c.CategoryName.Equals(
                categoryName,
                StringComparison.OrdinalIgnoreCase));

        if (exists)
            throw new InvalidOperationException(
                "Category already exists.");

        category.CategoryName = categoryName;
        category.Description = dto.Description?.Trim();

        await _repository.UpdateAsync(category);

        return true;
    }

    // Delete category
    public async Task<bool> DeleteAsync(int id)
    {
        var category = await _repository.GetByIdAsync(id);

        if (category == null)
            return false;

        await _repository.DeleteAsync(category);

        return true;
    }
}
