using System.Security.Claims;
using Joryta.Application.Common.Interfaces;
using Joryta.Application.Dtos;
using Microsoft.AspNetCore.Authorization;
using Joryta.Domain.Entities;
using Joryta.Infrastructure.Persistence;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Joryta.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/v1/proofs")]
public class ProofsController : ControllerBase
{
    private readonly IProofService _proofService;

    private readonly JorytaDbContext _db;
    public ProofsController(IProofService proofService, JorytaDbContext db) { _proofService = proofService; _db = db; }

    private string? CurrentUserId => User.FindFirstValue(ClaimTypes.NameIdentifier);

    /// <summary>Admin/operator uploads the digital proof for customer review.</summary>
    [Authorize(Policy = "RequirePrintOperator")]
    [HttpPost("upload")]
    public async Task<ActionResult<ProofStatusResponseDto>> UploadProof([FromBody] UploadProofDto dto, CancellationToken ct)
    {
        try
        {
            // Identity comes from the token, not the body
            return Ok(await _proofService.UploadDigitalProofAsync(dto with { AdminUserId = CurrentUserId! }, ct));
        }
        catch (KeyNotFoundException ex) { return NotFound(new { message = ex.Message }); }
    }

    /// <summary>Customer approves the digital proof.</summary>
    [HttpPost("approve")]
    public async Task<ActionResult<ProofStatusResponseDto>> ApproveProof([FromBody] ApproveProofDto dto, CancellationToken ct)
    {
        try
        {
            return Ok(await _proofService.ApproveProofAsync(dto with { CustomerUserId = CurrentUserId! }, ct));
        }
        catch (KeyNotFoundException ex) { return NotFound(new { message = ex.Message }); }
        catch (UnauthorizedAccessException ex) { return StatusCode(StatusCodes.Status403Forbidden, new { message = ex.Message }); }
        catch (InvalidOperationException ex) { return BadRequest(new { message = ex.Message }); }
    }

    /// <summary>Customer rejects the digital proof with notes.</summary>
    [HttpPost("reject")]
    public async Task<ActionResult<ProofStatusResponseDto>> RejectProof([FromBody] RejectProofDto dto, CancellationToken ct)
    {
        try
        {
            return Ok(await _proofService.RejectProofAsync(dto with { CustomerUserId = CurrentUserId! }, ct));
        }
        catch (KeyNotFoundException ex) { return NotFound(new { message = ex.Message }); }
        catch (UnauthorizedAccessException ex) { return StatusCode(StatusCodes.Status403Forbidden, new { message = ex.Message }); }
        catch (InvalidOperationException ex) { return BadRequest(new { message = ex.Message }); }
    }

    [HttpGet("item/{customItemId}")]
    public async Task<ActionResult<ProofStatusResponseDto>> GetProofStatus(string customItemId, CancellationToken ct)
    {
        // Only the order's owner or staff may read a proof (prevents reading other customers' files by ID)
        var staff = User.IsInRole(UserRoles.Admin) || User.IsInRole(UserRoles.PrintOperator);
        var uid = CurrentUserId;
        if (!staff && !await _db.Orders.AsNoTracking().AnyAsync(o => o.UserId == uid && o.CustomItems.Any(c => c.Id == customItemId), ct))
            return NotFound(new { message = "عنصر الطلب المخصص غير موجود" });
        var result = await _proofService.GetProofStatusAsync(customItemId, ct);
        return result == null ? NotFound(new { message = "عنصر الطلب المخصص غير موجود" }) : Ok(result);
    }
}
