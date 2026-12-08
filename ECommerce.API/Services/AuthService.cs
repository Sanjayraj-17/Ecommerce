
using ECommerce.API.DTOs.Auth;
using ECommerce.API.Models;
using ECommerce.API.Repositories.Interfaces;
using ECommerce.API.Services.Interfaces;
using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

namespace ECommerce.API.Services;

public class AuthService : IAuthService
{
    private readonly IUserRepository _userRepository;
    private readonly IRoleRepository _roleRepository;
    private readonly IPasswordHasher<User> _passwordHasher;
    private readonly IConfiguration _configuration;

    public AuthService(
        IUserRepository userRepository,
        IRoleRepository roleRepository,
        IPasswordHasher<User> passwordHasher,
        IConfiguration configuration)
    {
        _userRepository = userRepository;
        _roleRepository = roleRepository;
        _passwordHasher = passwordHasher;
        _configuration = configuration;
    }

    // Register a new customer
    public async Task<AuthResponseDto?> RegisterAsync(
        RegisterDto registerDto)
    {
        string email = registerDto.Email.Trim().ToLowerInvariant();

        // Check whether email already exists
        bool emailExists =
            await _userRepository.ExistsByEmailAsync(email);

        if (emailExists)
        {
            return null;
        }

        // Get Customer role
        var customerRole =
            await _roleRepository.GetByNameAsync("Customer");

        if (customerRole == null)
        {
            throw new InvalidOperationException(
                "Customer role does not exist.");
        }

        // Create user
        var user = new User
        {
            FullName = registerDto.FullName.Trim(),
            Email = email,
            RoleId = customerRole.RoleId,
            Role = customerRole,
            IsActive = true
        };

        // Hash password
        user.PasswordHash =
            _passwordHasher.HashPassword(user, registerDto.Password);

        // Save user
        await _userRepository.AddAsync(user);

        return GenerateAuthResponse(user);
    }

    // Login an existing user
    public async Task<AuthResponseDto?> LoginAsync(
        LoginDto loginDto)
    {
        string email = loginDto.Email.Trim().ToLowerInvariant();

        // Find user by email
        var user = await _userRepository.GetByEmailAsync(email);

        if (user == null || !user.IsActive)
        {
            return null;
        }

        // Verify password
        var passwordResult = _passwordHasher.VerifyHashedPassword(
            user,
            user.PasswordHash,
            loginDto.Password
        );

        if (passwordResult == PasswordVerificationResult.Failed)
        {
            return null;
        }

        return GenerateAuthResponse(user);
    }

    // Generate JWT token and authentication response
    private AuthResponseDto GenerateAuthResponse(User user)
    {
        string secretKey =
            _configuration["Jwt:SecretKey"]
            ?? throw new InvalidOperationException("JWT SecretKey is missing.");

        string issuer =
            _configuration["Jwt:Issuer"]
            ?? throw new InvalidOperationException("JWT Issuer is missing.");

        string audience =
            _configuration["Jwt:Audience"]
            ?? throw new InvalidOperationException("JWT Audience is missing.");

        int expiryMinutes =
            _configuration.GetValue<int>("Jwt:ExpiryMinutes");

        var expiresAt = DateTime.UtcNow.AddMinutes(expiryMinutes);

        var claims = new List<Claim>
        {
            new Claim(ClaimTypes.NameIdentifier, user.UserId.ToString()),
            new Claim(ClaimTypes.Name, user.FullName),
            new Claim(ClaimTypes.Email, user.Email),
            new Claim(ClaimTypes.Role, user.Role?.RoleName ?? string.Empty)
        };

        var key = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(secretKey)
        );

        var credentials = new SigningCredentials(
            key,
            SecurityAlgorithms.HmacSha256
        );

        var token = new JwtSecurityToken(
            issuer: issuer,
            audience: audience,
            claims: claims,
            expires: expiresAt,
            signingCredentials: credentials
        );

        string tokenString =
            new JwtSecurityTokenHandler().WriteToken(token);

        return new AuthResponseDto
        {
            UserId = user.UserId,
            FullName = user.FullName,
            Email = user.Email,
            Role = user.Role?.RoleName ?? string.Empty,
            Token = tokenString,
            ExpiresAt = expiresAt
        };
    }
}
