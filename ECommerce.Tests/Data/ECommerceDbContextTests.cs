
using ECommerce.API.Data;
using ECommerce.API.Models;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace ECommerce.Tests.Data;

public class ECommerceDbContextTests
{
    [Fact]
    public async Task Database_CanConnect_Successfully()
    {
        // Arrange: Create a temporary SQLite database connection
        await using var connection =
            new SqliteConnection("Data Source=:memory:");

        await connection.OpenAsync();

        var options =
            new DbContextOptionsBuilder<ECommerceDbContext>()
                .UseSqlite(connection)
                .Options;

        await using var context =
            new ECommerceDbContext(options);

        // Act: Check database connectivity
        bool canConnect =
            await context.Database.CanConnectAsync();

        // Assert: Verify the connection works
        Assert.True(canConnect);
    }


    [Fact]
    public void DbContext_HasCorrectEntityConfiguration()
    {
        // Arrange
        var options =
            new DbContextOptionsBuilder<ECommerceDbContext>()
                .UseSqlServer(
                    "Server=(localdb)\\MSSQLLocalDB;Database=ECommerceCodeFirstDB;Trusted_Connection=True;TrustServerCertificate=True;")
                .Options;

        using var context = new ECommerceDbContext(options);

        // Act
        var roleEntity = context.Model.FindEntityType(typeof(Role));
        var userEntity = context.Model.FindEntityType(typeof(User));

        // Assert: Check primary keys
        Assert.NotNull(roleEntity);
        Assert.NotNull(userEntity);

        Assert.Equal(
            "RoleId",
            roleEntity.FindPrimaryKey()!.Properties.Single().Name);

        Assert.Equal(
            "UserId",
            userEntity.FindPrimaryKey()!.Properties.Single().Name);

        // Assert: Check unique RoleName index
        var roleNameIndex = roleEntity.GetIndexes()
            .Single(i => i.Properties.Any(p => p.Name == "RoleName"));

        Assert.True(roleNameIndex.IsUnique);

        // Assert: Check unique Email index
        var emailIndex = userEntity.GetIndexes()
            .Single(i => i.Properties.Any(p => p.Name == "Email"));

        Assert.True(emailIndex.IsUnique);

        // Assert: Check User -> Role foreign key
        var roleForeignKey = userEntity.GetForeignKeys()
            .Single(fk => fk.PrincipalEntityType.ClrType == typeof(Role));

        Assert.Equal("RoleId", roleForeignKey.Properties.Single().Name);
    }

}
