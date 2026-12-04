namespace Joryta.Application.Dtos;

public record RegisterRequestDto(
    string FullName,
    string? Email,
    string Phone,
    string Password,
    string? Role
);

public record LoginRequestDto(
    string EmailOrPhone,
    string Password
);

public record AuthResponseDto(
    string Token,
    DateTime ExpiresAt,
    UserDto User
);

public record UserDto(
    string Id,
    string FullName,
    string? Email,
    string PhoneNumber,
    string Role
);