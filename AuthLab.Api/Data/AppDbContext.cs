using AuthLab.Api.Domain;
using Microsoft.EntityFrameworkCore;

namespace AuthLab.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<User> Users => Set<User>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>(entity =>
        {
            entity.ToTable("users");

            entity.HasKey(u => u.Id);
            entity.Property(u => u.Id)
                .HasColumnName("id")
                .HasColumnType("uuid");

            entity.Property(u => u.Email)
                .HasColumnName("email")
                .HasMaxLength(254)
                .IsRequired();
            entity.HasIndex(u => u.Email).IsUnique();

            entity.Property(u => u.PasswordHash)
                .HasColumnName("password_hash")
                .HasMaxLength(255)
                .IsRequired();

            entity.Property(u => u.CreatedAt)
                .HasColumnName("created_at")
                .HasColumnType("timestamptz")
                .IsRequired();

            entity.Property(u => u.PasswordResetTokenHash)
                .HasColumnName("password_reset_token_hash")
                .HasMaxLength(255);

            entity.Property(u => u.PasswordResetTokenExpiresAt)
                .HasColumnName("password_reset_token_expires_at")
                .HasColumnType("timestamptz");
        });
    }
}
