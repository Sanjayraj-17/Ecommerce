
using ECommerce.API.Models;
using ECommerce.API.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;

namespace ECommerce.API.Controllers;

[Route("api/[controller]")]
[ApiController]
public class ProductsController : ControllerBase
{
    private readonly IProductService _productService;

    public ProductsController(IProductService productService)
    {
        _productService = productService;
    }

    // GET: api/Products
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var products = await _productService.GetAllAsync();

        if (!User.IsInRole("Admin"))
        {
            products = products.Where(p => p.IsActive).ToList();
        }

        return Ok(products);
    }

    // GET: api/Products/1
    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        var product = await _productService.GetByIdAsync(id);

        if (product == null || (!product.IsActive && !User.IsInRole("Admin")))
            return NotFound("Product not found.");

        return Ok(product);
    }

    // POST: api/Products
    [Authorize(Roles = "Admin")]
    [HttpPost]
    public async Task<IActionResult> Create(Product product)
    {
        var result = await _productService.AddAsync(product);

        if (!result)
            return BadRequest(
                "Invalid product details or category does not exist.");

        return Ok("Product created successfully.");
    }

    // PUT: api/Products/1
    [Authorize(Roles = "Admin")]
    [HttpPut("{id}")]
    public async Task<IActionResult> Update(int id, Product product)
    {
        var result = await _productService.UpdateAsync(id, product);

        if (!result)
            return BadRequest(
                "Product not found, invalid product details, or category does not exist.");

        return Ok("Product updated successfully.");
    }

    // DELETE: api/Products/1
    [Authorize(Roles = "Admin")]
    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        try
        {
            var result = await _productService.DeleteAsync(id);

            if (!result)
                return NotFound("Product not found.");

            return Ok("Product deleted successfully.");
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(ex.Message);
        }
    }
}
