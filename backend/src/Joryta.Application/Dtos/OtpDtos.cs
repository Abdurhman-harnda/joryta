namespace Joryta.Application.Dtos;

public record OtpRequestDto(string Identifier);
public record OtpVerifyDto(string Identifier, string Code);
