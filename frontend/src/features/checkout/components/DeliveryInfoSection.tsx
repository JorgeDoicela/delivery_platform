"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { useTranslations } from "next-intl";
import type { UseFormRegister, UseFormSetValue, UseFormWatch, FieldErrors, Control } from "react-hook-form";
import { Controller } from "react-hook-form";
import { PhoneNumberInput } from "@/shared/components";
import type { CheckoutFormData } from "../schemas/checkoutSchema";
import { useAccountStore } from "@/features/account";
import { useAuthStore } from "@/features/auth";
import { useCartStore } from "@/features/cart";
import { useCurrentTenantQuery } from "@/features/tenant";
import { apiClient } from "@/shared/lib/api-client";
import { formatCurrency } from "@/shared/lib/utils";
import { reverseGeocode } from "@/shared/lib/geocoding";
import type { BranchCoverageDto, BranchCapacityResponse } from "@/shared/types/api";
import { AddressSelector } from "./AddressSelector";
import {
    Truck,
    Store,
    MapPin,
    CheckCircle2,
    Loader2,
    Bookmark,
    Clock,
} from "lucide-react";

interface DeliveryInfoSectionProps {
    register: UseFormRegister<CheckoutFormData>;
    setValue: UseFormSetValue<CheckoutFormData>;
    watch: UseFormWatch<CheckoutFormData>;
    control?: Control<CheckoutFormData>;
    errors: FieldErrors<CheckoutFormData>;
    coords: { lat: number; lng: number } | null;
    onLocationResolved: (lat: number, lng: number) => void;
}

export function DeliveryInfoSection({
    register,
    setValue,
    watch,
    control,
    errors,
    coords,
    onLocationResolved,
}: DeliveryInfoSectionProps) {
    const t = useTranslations("checkout.delivery");
    const tForm = useTranslations("checkout.form");
    const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
    const addresses = useAccountStore((s) => s.addresses);
    const fetchAddresses = useAccountStore((s) => s.fetchAddresses);

    const cartBranchId = useCartStore((s) => s.branchId);
    const setBranch = useCartStore((s) => s.setBranch);
    const setCartDeliveryType = useCartStore((s) => s.setDeliveryType);
    const setCalculatedDeliveryFee = useCartStore((s) => s.setCalculatedDeliveryFee);
    const calculatedDeliveryFee = useCartStore((s) => s.calculatedDeliveryFee);
    const subtotal = useCartStore((s) => s.getSubtotal());
    const tenantSlug = useCartStore((s) => s.tenantSlug);

    const { data: tenant } = useCurrentTenantQuery(tenantSlug);
    const enableDelivery = tenant?.enableDelivery ?? true;
    const enableTakeout = tenant?.enableTakeout ?? true;
    const showDeliveryModeSelector = enableDelivery && enableTakeout;
    const branches = useMemo(() => tenant?.branches ?? [], [tenant?.branches]);
    const hasMultipleBranches = branches.length > 1;
    const activeBranchForFee =
        branches.find((b) => b.id === cartBranchId) ?? branches[0];
    const baseDeliveryFee =
        activeBranchForFee?.effectiveDeliveryFee ?? tenant?.baseDeliveryFee ?? 1.5;
    const displayedDeliveryFee =
        calculatedDeliveryFee !== null ? calculatedDeliveryFee : baseDeliveryFee;

    const currentDeliveryType = watch("deliveryType");
    const isDelivery = currentDeliveryType === 1;
    const watchedAddressStreet = watch("addressStreet");

    // Estados de validación de cobertura
    const [isValidatingLocation, setIsValidatingLocation] = useState(false);
    const [coverageError, setCoverageError] = useState<string | null>(null);
    const [resolvedBranch, setResolvedBranch] = useState<BranchCoverageDto | null>(null);
    const [branchCapacity, setBranchCapacity] = useState<BranchCapacityResponse | null>(null);

    // Cargar direcciones guardadas si el usuario está autenticado
    useEffect(() => {
        if (isAuthenticated) {
            fetchAddresses();
        }
    }, [isAuthenticated, fetchAddresses]);

    // Sincronizar sucursal por defecto si no hay sucursal activa en carrito
    const firstBranch = branches[0];
    const firstBranchId = firstBranch?.id;
    const firstBranchName = firstBranch?.name;

    useEffect(() => {
        if (firstBranchId && firstBranchName && !cartBranchId) {
            setBranch(firstBranchId, firstBranchName);
        }
    }, [firstBranchId, firstBranchName, cartBranchId, setBranch]);

    // Sincronizar modalidad si el negocio solo tiene una opción habilitada
    useEffect(() => {
        if (enableDelivery && !enableTakeout && currentDeliveryType !== 1) {
            setValue("deliveryType", 1);
            setCartDeliveryType("delivery");
        } else if (!enableDelivery && enableTakeout && currentDeliveryType !== 2) {
            setValue("deliveryType", 2);
            setCartDeliveryType("takeout");
            const activeBranch = branches.find((b) => b.id === cartBranchId) || branches[0];
            if (activeBranch) {
                setValue("addressStreet", tForm("takeoutCounterPrefix", { branch: activeBranch.name }));
                setValue("addressReference", activeBranch.address);
            }
        }
    }, [enableDelivery, enableTakeout, currentDeliveryType, branches, cartBranchId, setValue, setCartDeliveryType, tForm]);

    // Validación de coordenadas mediante la API de Geofencing
    const validateCoordinates = useCallback(
        async (lat: number, lng: number) => {
            setIsValidatingLocation(true);
            setCoverageError(null);

            try {
                const branch = await apiClient.resolveBranch(lat, lng, subtotal);
                setResolvedBranch(branch);
                setBranch(branch.branchId, branch.branchName);
                if (typeof branch.calculatedDeliveryFee === "number") {
                    setCalculatedDeliveryFee(branch.calculatedDeliveryFee);
                }
                onLocationResolved(lat, lng);

                // Geocodificación inversa automática para que el cliente no deba escribir la calle
                try {
                    const detectedStreet = await reverseGeocode(lat, lng);
                    setValue("addressStreet", detectedStreet, { shouldValidate: true });
                } catch {
                    setValue(
                        "addressStreet",
                        t("gpsLocation", { lat: lat.toFixed(4), lng: lng.toFixed(4) }),
                        { shouldValidate: true }
                    );
                }

                try {
                    const isTakeout = !isDelivery;
                    const cap = await apiClient.getBranchCapacity(branch.branchId, branch.distanceKm, isTakeout);
                    setBranchCapacity(cap);
                } catch {
                    // Tolerancia a desconexión volátil de Redis
                }
            } catch (err: unknown) {
                const message =
                    err instanceof Error
                        ? err.message
                        : t("outOfCoverageDefault");
                setCoverageError(message);
                setResolvedBranch(null);
                setBranchCapacity(null);
            } finally {
                setIsValidatingLocation(false);
            }
        },
        [setBranch, setCalculatedDeliveryFee, onLocationResolved, setValue, isDelivery, subtotal, t]
    );

    // Recalcular tarifa de envío si cambia el subtotal (ej. alcanza envío gratis por monto mínimo)
    useEffect(() => {
        if (!isDelivery || !coords || !resolvedBranch) return;
        apiClient
            .resolveBranch(coords.lat, coords.lng, subtotal)
            .then((branch) => {
                setResolvedBranch(branch);
                if (typeof branch.calculatedDeliveryFee === "number") {
                    setCalculatedDeliveryFee(branch.calculatedDeliveryFee);
                }
            })
            .catch(() => {});
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [subtotal, isDelivery]);

    // Actualizar capacidad si cambia la modalidad (Delivery vs Takeout) sobre la sucursal ya resuelta
    useEffect(() => {
        if (!resolvedBranch) return;
        const isTakeout = !isDelivery;
        apiClient.getBranchCapacity(resolvedBranch.branchId, resolvedBranch.distanceKm, isTakeout)
            .then(setBranchCapacity)
            .catch(() => {});
    }, [resolvedBranch, isDelivery]);

    // Cambio de modalidad (Delivery vs Retiro en Local)
    const handleModeChange = (mode: "delivery" | "takeout") => {
        if (mode === "delivery") {
            setValue("deliveryType", 1);
            setCartDeliveryType("delivery");
            setValue("addressStreet", "");
        } else {
            setValue("deliveryType", 2);
            setCartDeliveryType("takeout");

            // En Retiro en Local, autocompletamos con la sucursal seleccionada
            const activeBranch = branches.find((b) => b.id === cartBranchId) || branches[0];
            if (activeBranch) {
                setValue("addressStreet", tForm("takeoutCounterPrefix", { branch: activeBranch.name }));
                setValue("addressReference", activeBranch.address);
            }
        }
    };

    // Autocompletar con dirección guardada del usuario
    const handleSelectSavedAddress = (addr: (typeof addresses)[0]) => {
        const fullStreet = addr.buildingNumber
            ? `${addr.street} #${addr.buildingNumber}`
            : addr.street;
        setValue("addressStreet", fullStreet);

        const refParts: string[] = [];
        if (addr.secondaryStreet) refParts.push(t("intersectionPrefix", { street: addr.secondaryStreet }));
        if (addr.reference) refParts.push(addr.reference);
        if (refParts.length > 0) {
            setValue("addressReference", refParts.join(". "));
        }

        if (addr.latitude && addr.longitude) {
            validateCoordinates(addr.latitude, addr.longitude);
        }
    };

    // Sucursal activa actual para información de retiro o entrega
    const currentBranch = branches.find((b) => b.id === cartBranchId) || branches[0];
    const initialMapLat = coords?.lat ?? currentBranch?.latitude ?? -0.33228;
    const initialMapLng = coords?.lng ?? currentBranch?.longitude ?? -78.557082;

    return (
        <div className="space-y-6">
            {/* 1. Selector Superior de Modalidad: Entrega a Domicilio vs Retiro en Local */}
            {showDeliveryModeSelector && (
                <div>
                    <label className="block text-sm font-bold text-text-muted uppercase tracking-wider mb-2.5 font-display">
                        {t("howToReceive")}
                    </label>
                    <div className="grid grid-cols-2 rounded-xl overflow-hidden border border-surface-border bg-surface-card">
                        <button
                            type="button"
                            onClick={() => handleModeChange("delivery")}
                            className={`py-3.5 px-3 sm:px-4 min-h-[50px] text-sm sm:text-base font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer font-display uppercase tracking-wide border-r border-surface-border ${isDelivery
                                ? "bg-brand-primary text-white"
                                : "bg-surface-card text-text-muted hover:text-text-strong hover:bg-surface-canvas"
                                }`}
                        >
                            <Truck className={`w-4 h-4 sm:w-5 sm:h-5 shrink-0 ${isDelivery ? "text-white" : "text-text-muted"}`} />
                            <span className="truncate">{t("delivery")}</span>
                            <span className={`text-xs sm:text-sm font-mono font-bold shrink-0 ${isDelivery ? "text-white/90" : "text-brand-primary"}`}>
                                ({displayedDeliveryFee === 0 ? t("free") : formatCurrency(displayedDeliveryFee)})
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={() => handleModeChange("takeout")}
                            className={`py-3.5 px-3 sm:px-4 min-h-[50px] text-sm sm:text-base font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer font-display uppercase tracking-wide ${!isDelivery
                                ? "bg-brand-primary text-white"
                                : "bg-surface-card text-text-muted hover:text-text-strong hover:bg-surface-canvas"
                                }`}
                        >
                            <Store className={`w-4 h-4 sm:w-5 sm:h-5 shrink-0 ${!isDelivery ? "text-white" : "text-text-muted"}`} />
                            <span className="truncate">{t("takeout")}</span>
                            <span className={`text-xs sm:text-sm font-mono font-bold shrink-0 ${!isDelivery ? "text-white/90" : "text-status-success"}`}>
                                ({t("free")})
                            </span>
                        </button>
                    </div>
                </div>
            )}

            {/* 2. Sección Dinámica según Modalidad */}
            {isDelivery ? (
                /* --- MODO A DOMICILIO --- */
                <div className="space-y-4">
                    {/* Direcciones Guardadas para usuarios con cuenta */}
                    {isAuthenticated && addresses.length > 0 && (
                        <div className="p-4 bg-surface-card sm:bg-surface-canvas rounded-2xl border border-surface-border space-y-2.5">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-text-muted uppercase tracking-wider">
                                <Bookmark className="w-4 h-4 text-brand-primary" />
                                <span>{t("useSavedAddress")}</span>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {addresses.map((addr) => (
                                    <button
                                        key={addr.id}
                                        type="button"
                                        onClick={() => handleSelectSavedAddress(addr)}
                                        className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-full text-sm font-semibold bg-surface-card hover:bg-surface-card-hover border border-surface-border hover:border-brand-primary text-text-strong transition-colors cursor-pointer"
                                    >
                                        <MapPin className="w-4 h-4 text-brand-primary" />
                                        <span>{addr.label}</span>
                                        {addr.isDefault && (
                                            <span className="text-xs font-bold text-text-muted uppercase">{t("defaultTag")}</span>
                                        )}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Ubicación de Entrega en Mapa Directo (Abierto Automáticamente) */}
                    <input type="hidden" {...register("addressStreet")} />

                    <div className="space-y-3" data-field="addressStreet">
                        {/* Mapa Interactivo MapLibre abierto directamente */}
                        <div className="space-y-2">
                            <div className="flex items-center justify-between text-sm">
                                <span className="font-bold text-text-strong font-display uppercase tracking-wide">
                                    {t("locateOnMap")}
                                </span>
                                {isValidatingLocation && (
                                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-primary">
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        <span>{t("validatingCoverage")}</span>
                                    </span>
                                )}
                            </div>

                            <AddressSelector
                                initialLat={initialMapLat}
                                initialLng={initialMapLng}
                                onLocationSelect={(lat, lng) => validateCoordinates(lat, lng)}
                            />
                        </div>

                        {/* Dirección Detectada Automáticamente */}
                        {watchedAddressStreet && (
                            <div className="px-4 py-3 rounded-xl bg-surface-canvas border border-surface-border flex items-center gap-3 text-sm animate-in fade-in">
                                <MapPin className="w-5 h-5 text-brand-primary shrink-0" />
                                <div className="min-w-0 flex-1">
                                    <span className="text-xs font-bold uppercase tracking-wider text-text-muted block font-display">
                                        {t("addressLabel")}
                                    </span>
                                    <p className="font-bold text-text-strong text-sm sm:text-base truncate">
                                        {watchedAddressStreet}
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* Error de validación si no se ha fijado un punto */}
                        {errors.addressStreet && !watchedAddressStreet && (
                            <p className="text-sm text-status-danger font-medium">
                                {errors.addressStreet.message || t("selectPointError")}
                            </p>
                        )}

                        {/* Referencia Adicional Única y 100% Opcional */}
                        <div>
                            <label className="block text-sm font-bold text-text-muted mb-1.5">
                                {t("referenceLabel")}
                            </label>
                            <input
                                {...register("addressReference")}
                                placeholder={t("referencePlaceholder")}
                                className="w-full text-base px-4 py-3 min-h-[48px] rounded-xl border border-surface-border focus:outline-none focus:ring-1 focus:ring-brand-primary focus:border-brand-primary bg-surface-card text-text-strong"
                            />
                        </div>
                    </div>

                    {/* Estado de Cobertura Confirmado */}
                    {resolvedBranch && (
                        <div className="px-4 py-3 rounded-xl bg-surface-canvas border border-surface-border text-sm animate-in fade-in">
                            <p className="font-bold text-text-strong">
                                {resolvedBranch.isDirectCoverage === false
                                    ? t("nearestBranch", { branch: resolvedBranch.branchName })
                                    : t("dispatchesBranch", { branch: resolvedBranch.branchName })}
                                {(resolvedBranch.estimatedRoadDistanceKm || resolvedBranch.distanceKm) ? (
                                    <span className="font-normal text-text-muted">
                                        {" "}{t("distanceEst", { distance: resolvedBranch.estimatedRoadDistanceKm ?? resolvedBranch.distanceKm ?? 0 })}
                                    </span>
                                ) : null}
                            </p>
                            {resolvedBranch.isFreeByMinimumOrder ? (
                                <p className="text-xs font-bold text-status-success mt-1">
                                    {t("freeByMinOrder")}
                                </p>
                            ) : resolvedBranch.isDynamicFeeApplied && typeof resolvedBranch.calculatedDeliveryFee === "number" ? (
                                <p className="text-xs font-medium text-text-muted mt-1">
                                    {t("dynamicFeeLabel")}{" "}
                                    <span className="font-bold font-mono text-text-strong">
                                        {formatCurrency(resolvedBranch.calculatedDeliveryFee)}
                                    </span>
                                </p>
                            ) : null}
                            {branchCapacity && (
                                <p className="text-xs font-medium text-text-muted mt-1">
                                    {t("estimatedDelivery")} <span className="font-bold text-text-strong">{branchCapacity.estimatedDeliveryTime}</span>
                                </p>
                            )}
                        </div>
                    )}

                    {/* Alerta de Fuera de Cobertura */}
                    {coverageError && (
                        <div className="px-4 py-3 rounded-xl bg-surface-canvas border border-surface-border text-sm animate-in fade-in">
                            <p className="font-bold text-status-warning">{t("outOfCoverageTitle")}</p>
                            <p className="text-xs text-text-muted mt-1 leading-relaxed">{coverageError}</p>
                        </div>
                    )}
                </div>
            ) : (
                /* --- MODO RETIRO EN LOCAL --- */
                <div className="space-y-4 animate-in fade-in duration-200">
                    {hasMultipleBranches ? (
                        /* Restaurante Multisucursal: el cliente elige en qué sede retira */
                        <div className="space-y-2.5">
                            <label className="block text-sm font-bold text-text-base">
                                {t("selectPickupBranch")}
                            </label>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {branches.map((b) => {
                                    const isSelected = b.id === cartBranchId;
                                    return (
                                        <button
                                            key={b.id}
                                            type="button"
                                            onClick={() => {
                                                setBranch(b.id, b.name);
                                                setValue("addressStreet", tForm("takeoutCounterPrefix", { branch: b.name }));
                                                setValue("addressReference", b.address);
                                            }}
                                            className={`p-3.5 rounded-xl border text-left text-sm transition-all cursor-pointer ${isSelected
                                                ? "border-brand-primary bg-surface-card ring-1 ring-brand-primary shadow-xs"
                                                : "border-surface-border hover:border-surface-border-subtle bg-surface-canvas/50"
                                                }`}
                                        >
                                            <div className="flex items-center justify-between mb-1">
                                                <span className="font-bold text-text-strong text-base font-display uppercase">
                                                    {b.name}
                                                </span>
                                                {isSelected && <CheckCircle2 className="w-5 h-5 text-brand-primary" />}
                                            </div>
                                            <p className="text-xs text-text-muted leading-snug truncate">
                                                {b.address}
                                            </p>
                                            <div className="flex items-center gap-1.5 text-xs text-text-muted mt-1.5">
                                                <Clock className="w-3.5 h-3.5 text-brand-primary shrink-0" />
                                                <span>{t("hoursRange", { open: b.openingTime, close: b.closingTime })}</span>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    ) : (
                        /* Restaurante Monosucursal: se le presenta directamente la sede única sin cuadros anidados */
                        <div className="flex items-start gap-3 p-4 rounded-xl bg-surface-canvas border border-surface-border/60 text-sm">
                            <Store className="w-5 h-5 text-brand-primary shrink-0 mt-0.5" />
                            <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                    <span className="font-bold text-text-strong font-display uppercase text-base">
                                        {t("branchHeading", { branch: currentBranch?.name || tForm("mainBranchFallback") })}
                                    </span>
                                    <span className="text-xs text-text-muted">
                                        {t("hoursRangeFull", { open: currentBranch?.openingTime || "10:30", close: currentBranch?.closingTime || "21:30" })}
                                    </span>
                                </div>
                                <p className="text-text-muted text-sm leading-relaxed">
                                    {currentBranch?.address || t("counterDirectFallback")}
                                </p>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* 3. Datos de Contacto del Cliente */}
            <div className="pt-2 space-y-3.5">
                <div>
                    <h4 className="text-base font-bold uppercase tracking-wider text-text-strong font-display">
                        {t("contactTitle")}
                    </h4>
                    <p className="text-sm text-text-muted">
                        {t("contactSubtitle")}
                    </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-bold text-text-base mb-1.5">
                            {t("fullNameLabel")}
                        </label>
                        <input
                            {...register("customerName")}
                            placeholder={t("fullNamePlaceholder")}
                            className="w-full text-base px-4 py-3 min-h-[50px] rounded-xl border border-surface-border focus:outline-none focus:ring-1 focus:ring-brand-primary focus:border-brand-primary bg-surface-card text-text-strong"
                        />
                        {errors.customerName && (
                            <p className="text-sm text-status-danger mt-1 font-medium">
                                {errors.customerName.message}
                            </p>
                        )}
                    </div>

                    <div data-field="customerPhone">
                        {control ? (
                            <Controller
                                name="customerPhone"
                                control={control}
                                render={({ field }) => (
                                    <PhoneNumberInput
                                        label={t("phoneLabel")}
                                        required
                                        value={field.value}
                                        onChange={field.onChange}
                                        onBlur={field.onBlur}
                                        error={errors.customerPhone?.message}
                                    />
                                )}
                            />
                        ) : (
                            <>
                                <label className="block text-sm font-bold text-text-base mb-1.5">
                                    {t("phoneLabel")} <span className="text-brand-primary">*</span>
                                </label>
                                <input
                                    {...register("customerPhone")}
                                    placeholder={t("phonePlaceholder")}
                                    className="w-full text-base px-4 py-3 min-h-[50px] rounded-xl border border-surface-border focus:outline-none focus:ring-1 focus:ring-brand-primary focus:border-brand-primary bg-surface-card text-text-strong"
                                />
                                {errors.customerPhone && (
                                    <p className="text-sm text-status-danger mt-1 font-medium">
                                        {errors.customerPhone.message}
                                    </p>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
