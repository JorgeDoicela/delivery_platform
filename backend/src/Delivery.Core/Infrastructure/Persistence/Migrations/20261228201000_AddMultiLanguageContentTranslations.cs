using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Delivery.Core.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddMultiLanguageContentTranslations : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "TranslationsJson",
                table: "Tenants",
                type: "jsonb",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "TranslationsJson",
                table: "TenantSettings",
                type: "jsonb",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "TranslationsJson",
                table: "Categories",
                type: "jsonb",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "TranslationsJson",
                table: "Products",
                type: "jsonb",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "TranslationsJson",
                table: "ModifierGroups",
                type: "jsonb",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "TranslationsJson",
                table: "ModifierOptions",
                type: "jsonb",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "TranslationsJson",
                table: "Tenants");

            migrationBuilder.DropColumn(
                name: "TranslationsJson",
                table: "TenantSettings");

            migrationBuilder.DropColumn(
                name: "TranslationsJson",
                table: "Categories");

            migrationBuilder.DropColumn(
                name: "TranslationsJson",
                table: "Products");

            migrationBuilder.DropColumn(
                name: "TranslationsJson",
                table: "ModifierGroups");

            migrationBuilder.DropColumn(
                name: "TranslationsJson",
                table: "ModifierOptions");
        }
    }
}
