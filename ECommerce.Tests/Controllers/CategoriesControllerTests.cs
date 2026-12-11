using ECommerce.API.Controllers;
using ECommerce.API.DTOs.Category;
using ECommerce.API.Services.Interfaces;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;
using Moq;
using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text;
using Xunit;

namespace ECommerce.Tests.Controllers;

public class CategoriesControllerTests
{
    private const string TestSecretKey =
        "ShopEase_Development_SecretKey_2026_Must_Be_At_Least_32_Characters";
    private const string TestIssuer = "ShopEase.API";
    private const string TestAudience = "ShopEase.Client";

    private static string CreateJwtToken(string role, int userId = 1)
    {
        var claims = new List<Claim>
        {
            new Claim(ClaimTypes.NameIdentifier, userId.ToString()),
            new Claim(ClaimTypes.Name, $"{role} User"),
            new Claim(ClaimTypes.Email, $"{role.ToLowerInvariant()}@example.com"),
            new Claim(ClaimTypes.Role, role)
        };

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(TestSecretKey));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: TestIssuer,
            audience: TestAudience,
            claims: claims,
            expires: DateTime.UtcNow.AddMinutes(30),
            signingCredentials: credentials);

        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    private static async Task<WebApplication> CreateTestAppAsync(Mock<ICategoryService> mockService)
    {
        var builder = WebApplication.CreateBuilder();
        builder.WebHost.UseUrls("http://127.0.0.1:0");

        builder.Services.AddControllers()
            .AddApplicationPart(typeof(CategoriesController).Assembly);

        builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(options =>
            {
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidateAudience = true,
                    ValidateLifetime = true,
                    ValidateIssuerSigningKey = true,
                    ValidIssuer = TestIssuer,
                    ValidAudience = TestAudience,
                    IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(TestSecretKey)),
                    ClockSkew = TimeSpan.Zero
                };
            });

        builder.Services.AddAuthorization();
        builder.Services.AddSingleton(mockService.Object);

        var app = builder.Build();
        app.UseAuthentication();
        app.UseAuthorization();
        app.MapControllers();

        await app.StartAsync();
        return app;
    }

    [Fact]
    public void CategoriesController_OnlyModificationEndpointsRequireAdmin()
    {
        var controllerAuth = typeof(CategoriesController)
            .GetCustomAttributes(typeof(AuthorizeAttribute), false);
        Assert.Empty(controllerAuth);

        var getAllAuth = typeof(CategoriesController)
            .GetMethod(nameof(CategoriesController.GetAll))!
            .GetCustomAttributes(typeof(AuthorizeAttribute), false);
        Assert.Empty(getAllAuth);

        var getByIdAuth = typeof(CategoriesController)
            .GetMethod(nameof(CategoriesController.GetById))!
            .GetCustomAttributes(typeof(AuthorizeAttribute), false);
        Assert.Empty(getByIdAuth);

        foreach (var methodName in new[]
        {
            nameof(CategoriesController.Create),
            nameof(CategoriesController.Update),
            nameof(CategoriesController.Delete)
        })
        {
            var attr = typeof(CategoriesController)
                .GetMethod(methodName)!
                .GetCustomAttributes(typeof(AuthorizeAttribute), false)
                .Cast<AuthorizeAttribute>()
                .SingleOrDefault();

            Assert.NotNull(attr);
            Assert.Equal("Admin", attr!.Roles);
        }
    }

    [Fact]
    public async Task CustomerJwt_CanViewCategories_ButGets403OnPostPutDelete()
    {
        var mockService = new Mock<ICategoryService>();
        mockService.Setup(s => s.GetAllAsync()).ReturnsAsync(new List<CategoryResponseDto>
        {
            new CategoryResponseDto { CategoryId = 3, CategoryName = "fashion", Description = "Fashion items" }
        });
        mockService.Setup(s => s.GetByIdAsync(3)).ReturnsAsync(
            new CategoryResponseDto { CategoryId = 3, CategoryName = "fashion", Description = "Fashion items" });

        await using var app = await CreateTestAppAsync(mockService);
        using var client = new HttpClient { BaseAddress = new Uri(app.Urls.First()) };
        client.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", CreateJwtToken("Customer", userId: 2));

        var getAllResponse = await client.GetAsync("/api/Categories");
        var getByIdResponse = await client.GetAsync("/api/Categories/3");
        var postResponse = await client.PostAsJsonAsync("/api/Categories", new CreateCategoryDto
        {
            CategoryName = "Electronics",
            Description = "Electronics items"
        });
        var putResponse = await client.PutAsJsonAsync("/api/Categories/3", new UpdateCategoryDto
        {
            CategoryName = "Updated Fashion"
        });
        var deleteResponse = await client.DeleteAsync("/api/Categories/3");

        Assert.Equal(HttpStatusCode.OK, getAllResponse.StatusCode);
        Assert.Equal(HttpStatusCode.OK, getByIdResponse.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, postResponse.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, putResponse.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, deleteResponse.StatusCode);

        mockService.Verify(s => s.CreateAsync(It.IsAny<CreateCategoryDto>()), Times.Never);
        mockService.Verify(s => s.UpdateAsync(It.IsAny<int>(), It.IsAny<UpdateCategoryDto>()), Times.Never);
        mockService.Verify(s => s.DeleteAsync(It.IsAny<int>()), Times.Never);
    }

    [Fact]
    public async Task AdminJwt_IsAuthorizedForGetPostPutDelete()
    {
        var mockService = new Mock<ICategoryService>();
        mockService.Setup(s => s.GetAllAsync()).ReturnsAsync(new List<CategoryResponseDto>
        {
            new CategoryResponseDto { CategoryId = 3, CategoryName = "fashion" }
        });
        mockService.Setup(s => s.CreateAsync(It.IsAny<CreateCategoryDto>())).ReturnsAsync(
            new CategoryResponseDto { CategoryId = 4, CategoryName = "Electronics" });
        mockService.Setup(s => s.UpdateAsync(4, It.IsAny<UpdateCategoryDto>())).ReturnsAsync(true);
        mockService.Setup(s => s.DeleteAsync(4)).ReturnsAsync(true);

        await using var app = await CreateTestAppAsync(mockService);
        using var client = new HttpClient { BaseAddress = new Uri(app.Urls.First()) };
        client.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", CreateJwtToken("Admin", userId: 1));

        var getResponse = await client.GetAsync("/api/Categories");
        var postResponse = await client.PostAsJsonAsync("/api/Categories", new CreateCategoryDto
        {
            CategoryName = "Electronics"
        });
        var putResponse = await client.PutAsJsonAsync("/api/Categories/4", new UpdateCategoryDto
        {
            CategoryName = "Electronics Updated"
        });
        var deleteResponse = await client.DeleteAsync("/api/Categories/4");

        Assert.Equal(HttpStatusCode.OK, getResponse.StatusCode);
        Assert.Equal(HttpStatusCode.Created, postResponse.StatusCode);
        Assert.Equal(HttpStatusCode.OK, putResponse.StatusCode);
        Assert.Equal(HttpStatusCode.OK, deleteResponse.StatusCode);
    }
}
