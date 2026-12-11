
using ECommerce.API.Models;
using Microsoft.EntityFrameworkCore;

namespace ECommerce.API.Data;

public class ECommerceDbContext : DbContext
{
    public ECommerceDbContext(
        DbContextOptions<ECommerceDbContext> options)
        : base(options)
    {
    }

    public DbSet<Role> Roles { get; set; }

    public DbSet<User> Users { get; set; }

    public DbSet<Product> Products { get; set; }

    public DbSet<Category> Categories { get; set; }

    public DbSet<Cart> Carts { get; set; }

    public DbSet<CartItem> CartItems { get; set; }

    public DbSet<Order> Orders { get; set; }

    public DbSet<OrderItem> OrderItems { get; set; }

    public DbSet<Payment> Payments { get; set; }

    public DbSet<Inventory> Inventories { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Roles table configuration
        modelBuilder.Entity<Role>(entity =>
        {
            entity.HasKey(r => r.RoleId);

            entity.Property(r => r.RoleName)
                  .HasMaxLength(50)
                  .IsRequired();

            entity.HasIndex(r => r.RoleName)
                  .IsUnique();
        });

        // Users table configuration
        modelBuilder.Entity<User>(entity =>
        {
            entity.HasKey(u => u.UserId);

            entity.Property(u => u.FullName)
                  .HasMaxLength(100)
                  .IsRequired();

            entity.Property(u => u.Email)
                  .HasMaxLength(150)
                  .IsRequired();

            entity.HasIndex(u => u.Email)
                  .IsUnique();

            entity.Property(u => u.PasswordHash)
                  .HasMaxLength(255)
                  .IsRequired();

            entity.Property(u => u.IsActive)
                  .HasDefaultValue(true);

            entity.Property(u => u.CreatedAt)
                  .HasDefaultValueSql("SYSDATETIME()");

            entity.HasOne(u => u.Role)
                  .WithMany(r => r.Users)
                  .HasForeignKey(u => u.RoleId)
                  .IsRequired();
        });

        // Categories table configuration
        modelBuilder.Entity<Category>(entity =>
        {
            entity.HasKey(c => c.CategoryId);

            entity.Property(c => c.CategoryName)
                  .HasMaxLength(100)
                  .IsRequired();

            entity.Property(c => c.Description)
                  .HasMaxLength(500);

            entity.HasIndex(c => c.CategoryName)
                  .IsUnique();
        });

        // Products table configuration
        modelBuilder.Entity<Product>(entity =>
        {
            entity.HasKey(p => p.ProductId);

            entity.Property(p => p.ProductName)
                  .HasMaxLength(150)
                  .IsRequired();

            entity.Property(p => p.Description)
                  .HasMaxLength(500);

            entity.Property(p => p.Price)
                  .HasColumnType("decimal(18,2)")
                  .IsRequired();

            entity.Property(p => p.StockQuantity)
                  .IsRequired();

            entity.Property(p => p.IsActive)
                  .HasDefaultValue(true);

            entity.Property(p => p.CreatedAt)
                  .HasDefaultValueSql("SYSDATETIME()");

            // One Category can have many Products
            entity.HasOne(p => p.Category)
                  .WithMany(c => c.Products)
                  .HasForeignKey(p => p.CategoryId)
                  .IsRequired(false)
                  .OnDelete(DeleteBehavior.SetNull);
        });

        // Carts table configuration
        modelBuilder.Entity<Cart>(entity =>
        {
            entity.HasKey(c => c.CartId);

            entity.Property(c => c.CreatedAt)
                  .HasDefaultValueSql("SYSDATETIME()");

            // One User has one Cart
            entity.HasOne(c => c.User)
                  .WithOne(u => u.Cart)
                  .HasForeignKey<Cart>(c => c.UserId)
                  .IsRequired()
                  .OnDelete(DeleteBehavior.Cascade);
        });

        // CartItems table configuration
        modelBuilder.Entity<CartItem>(entity =>
        {
            entity.HasKey(ci => ci.CartItemId);

            entity.Property(ci => ci.Quantity)
                  .IsRequired();

            // One Cart can have many CartItems
            entity.HasOne(ci => ci.Cart)
                  .WithMany(c => c.CartItems)
                  .HasForeignKey(ci => ci.CartId)
                  .OnDelete(DeleteBehavior.Cascade);

            // One Product can appear in many CartItems
            entity.HasOne(ci => ci.Product)
                  .WithMany(p => p.CartItems)
                  .HasForeignKey(ci => ci.ProductId)
                  .OnDelete(DeleteBehavior.Restrict);

            // Prevent duplicate products in the same cart
            entity.HasIndex(ci => new { ci.CartId, ci.ProductId })
                  .IsUnique();
        });

        // Orders table configuration
        modelBuilder.Entity<Order>(entity =>
        {
            entity.HasKey(o => o.OrderId);

            entity.Property(o => o.TotalAmount)
                  .HasColumnType("decimal(18,2)")
                  .IsRequired();

            entity.Property(o => o.OrderStatus)
                  .HasMaxLength(50)
                  .IsRequired();

            entity.Property(o => o.ShippingAddress)
                  .HasMaxLength(500)
                  .IsRequired();

            entity.Property(o => o.OrderDate)
                  .HasDefaultValueSql("SYSDATETIME()");

            // One User can have many Orders
            entity.HasOne(o => o.User)
                  .WithMany(u => u.Orders)
                  .HasForeignKey(o => o.UserId)
                  .OnDelete(DeleteBehavior.Restrict);
        });

        // OrderItems table configuration
        modelBuilder.Entity<OrderItem>(entity =>
        {
            entity.HasKey(oi => oi.OrderItemId);

            entity.Property(oi => oi.Quantity)
                  .IsRequired();

            entity.Property(oi => oi.UnitPrice)
                  .HasColumnType("decimal(18,2)")
                  .IsRequired();

            // One Order can have many OrderItems
            entity.HasOne(oi => oi.Order)
                  .WithMany(o => o.OrderItems)
                  .HasForeignKey(oi => oi.OrderId)
                  .OnDelete(DeleteBehavior.Cascade);

            // One Product can appear in many OrderItems
            entity.HasOne(oi => oi.Product)
                  .WithMany()
                  .HasForeignKey(oi => oi.ProductId)
                  .OnDelete(DeleteBehavior.Restrict);
        });

        // Payments table configuration
        modelBuilder.Entity<Payment>(entity =>
        {
            entity.HasKey(p => p.PaymentId);

            entity.Property(p => p.PaymentMethod)
                  .HasMaxLength(50)
                  .IsRequired();

            entity.Property(p => p.Amount)
                  .HasColumnType("decimal(18,2)")
                  .IsRequired();

            entity.Property(p => p.PaymentStatus)
                  .HasMaxLength(50)
                  .IsRequired();

            entity.Property(p => p.TransactionReference)
                  .HasMaxLength(150);

            entity.Property(p => p.CreatedAt)
                  .HasDefaultValueSql("SYSDATETIME()");

            // One Order has one Payment
            entity.HasOne(p => p.Order)
                  .WithOne(o => o.Payment)
                  .HasForeignKey<Payment>(p => p.OrderId)
                  .OnDelete(DeleteBehavior.Cascade);
        });

        // Inventory table configuration
        modelBuilder.Entity<Inventory>(entity =>
        {
            entity.HasKey(i => i.InventoryId);

            entity.Property(i => i.AvailableStock)
                  .IsRequired();

            entity.Property(i => i.ReorderLevel)
                  .HasDefaultValue(5)
                  .IsRequired();

            entity.Property(i => i.LastUpdated)
                  .HasDefaultValueSql("SYSDATETIME()");

            // One Product has one Inventory record
            entity.HasOne(i => i.Product)
                  .WithOne(p => p.Inventory)
                  .HasForeignKey<Inventory>(i => i.ProductId)
                  .IsRequired()
                  .OnDelete(DeleteBehavior.Cascade);

            // Ensure one Inventory record per Product
            entity.HasIndex(i => i.ProductId)
                  .IsUnique();
        });
    }
}
