namespace Joryta.Application.Dtos;

public record DayStatDto(string Date, int Orders, decimal Revenue);
public record TopItemDto(string Name, int Quantity, decimal Revenue);
public record AdminReportDto(List<DayStatDto> Days, List<TopItemDto> Top, int OrdersTotal, decimal RevenueTotal, decimal AvgOrder);
