using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Delivery.Core.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddMultiTenantI18nFoundation : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "DefaultLocale",
                table: "TenantSettings",
                type: "character varying(10)",
                maxLength: 10,
                nullable: false,
                defaultValue: "es");

            migrationBuilder.AddColumn<string>(
                name: "SupportedLocalesJson",
                table: "TenantSettings",
                type: "text",
                nullable: false,
                defaultValue: "[\"es\",\"en\"]");

            migrationBuilder.AddColumn<string>(
                name: "PreferredLocale",
                table: "Users",
                type: "character varying(10)",
                maxLength: 10,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Locale",
                table: "Orders",
                type: "character varying(10)",
                maxLength: 10,
                nullable: false,
                defaultValue: "es");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "DefaultLocale",
                table: "TenantSettings");

            migrationBuilder.DropColumn(
                name: "SupportedLocalesJson",
                table: "TenantSettings");

            migrationBuilder.DropColumn(
                name: "PreferredLocale",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "Locale",
                table: "Orders");
        }
    }
}
