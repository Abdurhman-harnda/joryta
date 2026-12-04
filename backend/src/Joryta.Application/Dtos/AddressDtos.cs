namespace Joryta.Application.Dtos;

public record AddressDto(string Id, string City, string District, string StreetAddress, string? ShortAddress, bool IsDefault);

public record UpsertAddressDto(string City, string District, string StreetAddress, string? ShortAddress, bool IsDefault);
