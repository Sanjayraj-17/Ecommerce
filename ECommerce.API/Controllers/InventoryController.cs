
using ECommerce.API.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ECommerce.API.Controllers;

[Route("api/[controller]")]
[ApiController]
[Authorize(Roles = "Admin")]
public class InventoryController : ControllerBase
{
    private readonly IInventoryService _inventoryService;

    public InventoryController(IInventoryService inventoryService)
    {
        _inventoryService = inventoryService;
    }

    // GET: api/Inventory
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var inventory = await _inventoryService.GetAllAsync();
        return Ok(inventory);
    }

    // GET: api/Inventory/5
    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        var inventory = await _inventoryService.GetByIdAsync(id);

        if (inventory == null)
            return NotFound("Inventory not found.");

        return Ok(inventory);
    }

    // GET: api/Inventory/product/5
    [HttpGet("product/{productId}")]
    public async Task<IActionResult> GetByProductId(int productId)
    {
        var inventory = await _inventoryService.GetByProductIdAsync(productId);

        if (inventory == null)
            return NotFound("Inventory not found for this product.");

        return Ok(inventory);
    }

    // POST: api/Inventory/adjust/5?quantity=10
    [HttpPost("adjust/{productId}")]
    public async Task<IActionResult> AdjustStock(int productId, [FromQuery] int quantity)
    {
        var result = await _inventoryService.AdjustStockAsync(productId, quantity);

        if (!result)
            return BadRequest("Invalid quantity or inventory not found.");

        return Ok("Stock adjusted successfully.");
    }

    // GET: api/Inventory/low-stock
    [HttpGet("low-stock")]
    public async Task<IActionResult> GetLowStock()
    {
        var inventory = await _inventoryService.GetLowStockAsync();
        return Ok(inventory);
    }

    // GET: api/Inventory/out-of-stock
    [HttpGet("out-of-stock")]
    public async Task<IActionResult> GetOutOfStock()
    {
        var inventory = await _inventoryService.GetOutOfStockAsync();
        return Ok(inventory);
    }
}
