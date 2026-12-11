
using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ECommerce.API.Migrations
{
    /// <inheritdoc />
    public partial class AddInventory : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // 1. Create the Inventories table
            migrationBuilder.CreateTable(
                name: "Inventories",
                columns: table => new
                {
                    InventoryId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),

                    ProductId = table.Column<int>(type: "int", nullable: false),

                    AvailableStock = table.Column<int>(type: "int", nullable: false),

                    ReorderLevel = table.Column<int>(
                        type: "int",
                        nullable: false,
                        defaultValue: 5),

                    LastUpdated = table.Column<DateTime>(
                        type: "datetime2",
                        nullable: false,
                        defaultValueSql: "SYSDATETIME()")
                },
                constraints: table =>
                {
                    table.PrimaryKey(
                        "PK_Inventories",
                        x => x.InventoryId);

                    table.ForeignKey(
                        name: "FK_Inventories_Products_ProductId",
                        column: x => x.ProductId,
                        principalTable: "Products",
                        principalColumn: "ProductId",
                        onDelete: ReferentialAction.Cascade);
                });

            // 2. Preserve existing product stock values
            migrationBuilder.Sql(@"
                INSERT INTO Inventories
                    (ProductId, AvailableStock, ReorderLevel, LastUpdated)
                SELECT
                    ProductId,
                    StockQuantity,
                    5,
                    GETUTCDATE()
                FROM Products;
            ");

            // 3. Ensure each product has only one Inventory record
            migrationBuilder.CreateIndex(
                name: "IX_Inventories_ProductId",
                table: "Inventories",
                column: "ProductId",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Remove the Inventories table if migration is rolled back
            migrationBuilder.DropTable(
                name: "Inventories");
        }
    }
}
