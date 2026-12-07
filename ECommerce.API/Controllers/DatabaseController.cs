
using ECommerce.API.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ECommerce.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class DatabaseController : ControllerBase
{
    private readonly ECommerceDbContext _context;

    public DatabaseController(ECommerceDbContext context)
    {
        _context = context;
    }

    [HttpGet("connection")]
    public async Task<IActionResult> CheckConnection()
    {
        try
        {
            bool connected =
                await _context.Database.CanConnectAsync();

            if (connected)
            {
                return Ok(new
                {
                    Message = "SQL Server connected successfully!"
                });
            }

            return StatusCode(503, new
            {
                Message = "Database connection failed."
            });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new
            {
                Message = "Database connection error.",
                Error = ex.Message
            });
        }
    }
}
