using Delivery.Features.Common.Endpoints;
using Delivery.Features.Common.Http;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;

namespace Delivery.Features.Tenants.UpdateTenantStorefrontMode;

public sealed class UpdateTenantStorefrontModeEndpoint : IEndpoint
{
    public void MapEndpoint(IEndpointRouteBuilder app)
    {
        app.MapPatch("/api/tenants/{tenantId:guid}/storefront-mode", async (
            Guid tenantId,
            UpdateTenantStorefrontModeRequest request,
            UpdateTenantStorefrontModeHandler handler,
            CancellationToken ct) =>
        {
            var result = await handler.Handle(
                new UpdateTenantStorefrontModeCommand(tenantId, request.StorefrontMode),
                ct);
            return result.ToHttpResult();
        })
        .WithTags("Tenants")
        .WithName("UpdateTenantStorefrontMode")
        .WithSummary("Actualiza el modo comercial de vitrina (FullEcommerce, WhatsAppCatalog, LandingOnly) de un comercio. Exclusivo SuperAdmin.")
        .RequireAuthorization("SuperAdminOnly")
        .Produces<UpdateTenantStorefrontModeResponse>(StatusCodes.Status200OK)
        .ProducesProblem(StatusCodes.Status400BadRequest)
        .ProducesProblem(StatusCodes.Status404NotFound);
    }
}
