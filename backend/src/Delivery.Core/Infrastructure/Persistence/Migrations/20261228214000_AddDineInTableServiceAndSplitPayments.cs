using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Delivery.Core.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddDineInTableServiceAndSplitPayments : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "EnableDineInOverride",
                table: "Branches",
                type: "boolean",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Zone",
                table: "DiningTables",
                type: "character varying(60)",
                maxLength: 60,
                nullable: false,
                defaultValue: "Salón Principal");

            migrationBuilder.AddColumn<int>(
                name: "Capacity",
                table: "DiningTables",
                type: "integer",
                nullable: false,
                defaultValue: 4);

            migrationBuilder.AddColumn<int>(
                name: "DisplayOrder",
                table: "DiningTables",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.CreateIndex(
                name: "IX_DiningTables_TenantId_BranchId_DisplayOrder",
                table: "DiningTables",
                columns: new[] { "TenantId", "BranchId", "DisplayOrder" });

            migrationBuilder.AddColumn<decimal>(
                name: "PaidAmount",
                table: "Orders",
                type: "numeric(18,2)",
                precision: 18,
                scale: 2,
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.AddColumn<int>(
                name: "GuestCount",
                table: "Orders",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "OpenedByUserId",
                table: "Orders",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "BillingRequestedAt",
                table: "Orders",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "ClosedAt",
                table: "Orders",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "RoundNumber",
                table: "OrderItems",
                type: "integer",
                nullable: false,
                defaultValue: 1);

            migrationBuilder.AddColumn<string>(
                name: "GuestLabel",
                table: "OrderItems",
                type: "character varying(50)",
                maxLength: 50,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "KitchenStatus",
                table: "OrderItems",
                type: "character varying(50)",
                maxLength: 50,
                nullable: false,
                defaultValue: "Confirmed");

            migrationBuilder.AddColumn<DateTime>(
                name: "SentToKitchenAt",
                table: "OrderItems",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "PaidQuantity",
                table: "OrderItems",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.CreateTable(
                name: "OrderPayments",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    TenantId = table.Column<Guid>(type: "uuid", nullable: false),
                    OrderId = table.Column<Guid>(type: "uuid", nullable: false),
                    ShiftId = table.Column<Guid>(type: "uuid", nullable: true),
                    PaymentMethod = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    Amount = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                    CashReceived = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: true),
                    ChangeDue = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: true),
                    PayerLabel = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: true),
                    PaidItemsSummary = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    ProcessedByUserId = table.Column<Guid>(type: "uuid", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_OrderPayments", x => x.Id);
                    table.ForeignKey(
                        name: "FK_OrderPayments_CashShifts_ShiftId",
                        column: x => x.ShiftId,
                        principalTable: "CashShifts",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "FK_OrderPayments_Orders_OrderId",
                        column: x => x.OrderId,
                        principalTable: "Orders",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_OrderPayments_Tenants_TenantId",
                        column: x => x.TenantId,
                        principalTable: "Tenants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_OrderPayments_Users_ProcessedByUserId",
                        column: x => x.ProcessedByUserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateIndex(
                name: "IX_OrderPayments_OrderId",
                table: "OrderPayments",
                column: "OrderId");

            migrationBuilder.CreateIndex(
                name: "IX_OrderPayments_ProcessedByUserId",
                table: "OrderPayments",
                column: "ProcessedByUserId");

            migrationBuilder.CreateIndex(
                name: "IX_OrderPayments_ShiftId",
                table: "OrderPayments",
                column: "ShiftId");

            migrationBuilder.CreateIndex(
                name: "IX_OrderPayments_TenantId_OrderId_CreatedAt",
                table: "OrderPayments",
                columns: new[] { "TenantId", "OrderId", "CreatedAt" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "OrderPayments");

            migrationBuilder.DropIndex(
                name: "IX_DiningTables_TenantId_BranchId_DisplayOrder",
                table: "DiningTables");

            migrationBuilder.DropColumn(name: "EnableDineInOverride", table: "Branches");
            migrationBuilder.DropColumn(name: "Zone", table: "DiningTables");
            migrationBuilder.DropColumn(name: "Capacity", table: "DiningTables");
            migrationBuilder.DropColumn(name: "DisplayOrder", table: "DiningTables");
            migrationBuilder.DropColumn(name: "PaidAmount", table: "Orders");
            migrationBuilder.DropColumn(name: "GuestCount", table: "Orders");
            migrationBuilder.DropColumn(name: "OpenedByUserId", table: "Orders");
            migrationBuilder.DropColumn(name: "BillingRequestedAt", table: "Orders");
            migrationBuilder.DropColumn(name: "ClosedAt", table: "Orders");
            migrationBuilder.DropColumn(name: "RoundNumber", table: "OrderItems");
            migrationBuilder.DropColumn(name: "GuestLabel", table: "OrderItems");
            migrationBuilder.DropColumn(name: "KitchenStatus", table: "OrderItems");
            migrationBuilder.DropColumn(name: "SentToKitchenAt", table: "OrderItems");
            migrationBuilder.DropColumn(name: "PaidQuantity", table: "OrderItems");
        }
    }
}
