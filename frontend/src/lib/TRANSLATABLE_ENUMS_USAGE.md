# Translatable Enums Hook - Usage Guide

## Overview

The `useStatusConfig()` hook provides a centralized, memoized source of all enum configurations (invoiceStatus, bookingStatus, riskLevel, transportMode, positions, roles) with:

- **Bilingual labels** (English & Spanish)
- **Color schemes** (text + background)
- **Badge variants** (for UI consistency)
- **Lucide icons** (for visual representation)
- **Type safety** with exported enum types

This eliminates enum redefinition across pages and ensures consistency.

## Basic Usage

```tsx
import { useStatusConfig, InvoiceStatus } from '@/lib/translatable-enums';

function InvoicesPage() {
  const config = useStatusConfig({ locale: 'es' });
  
  // Access invoice status configs
  const paidConfig = config.invoiceStatus[InvoiceStatus.PAID];
  
  return (
    <Badge variant={paidConfig.variant} className={paidConfig.backgroundColor}>
      {paidConfig.label}
    </Badge>
  );
}
```

## API Reference

### `useStatusConfig(params?: UseStatusConfigParams): StatusConfig`

Returns all enum configurations with localized labels.

**Parameters:**
- `locale` (optional): `'en'` | `'es'` - Defaults to `'en'`

**Returns:**
```typescript
{
  invoiceStatus: Record<InvoiceStatus, EnumConfig>,
  bookingStatus: Record<BookingStatus, EnumConfig>,
  riskLevel: Record<RiskLevel, EnumConfig>,
  transportMode: Record<TransportMode, EnumConfig>,
  positions: Record<Position, EnumConfig>,
  roles: Record<Role, EnumConfig>,
}
```

### `EnumConfig` Interface

```typescript
interface EnumConfig {
  label: string;           // Localized label (set by locale param)
  labelEs: string;         // Spanish label
  color: string;           // Tailwind text color class
  backgroundColor: string; // Tailwind bg color class
  variant: BadgeVariant;   // 'default' | 'secondary' | 'destructive' | 'success' | 'warning' | 'danger'
  icon?: LucideIcon;       // Optional Lucide icon component
}
```

## Helper Functions

### `getEnumLabel(enumValue, enumConfig, locale): string`
Get the localized label for a specific enum value.

```tsx
import { getEnumLabel, InvoiceStatus } from '@/lib/translatable-enums';

const label = getEnumLabel(InvoiceStatus.PAID, config.invoiceStatus, 'es');
// Returns: "Pagada"
```

### `getEnumIcon(enumValue, enumConfig): LucideIcon | undefined`
Get the Lucide icon component for an enum value.

```tsx
import { getEnumIcon } from '@/lib/translatable-enums';

const IconComponent = getEnumIcon(InvoiceStatus.PAID, config.invoiceStatus);
return <IconComponent className="w-4 h-4" />;
```

### `getEnumColor(enumValue, enumConfig): string`
Get the text color class for an enum value.

```tsx
import { getEnumColor } from '@/lib/translatable-enums';

const color = getEnumColor(InvoiceStatus.PAID, config.invoiceStatus);
// Returns: "text-emerald-600"
```

### `getEnumVariant(enumValue, enumConfig): BadgeVariant`
Get the badge variant for an enum value.

```tsx
import { getEnumVariant } from '@/lib/translatable-enums';

const variant = getEnumVariant(InvoiceStatus.PAID, config.invoiceStatus);
// Returns: "success"
```

## Exported Enum Types

Use these for type safety and autocomplete:

```typescript
import {
  InvoiceStatus,
  BookingStatus,
  RiskLevel,
  TransportMode,
  Position,
  Role,
} from '@/lib/translatable-enums';

function handleInvoiceStatusChange(status: InvoiceStatus) {
  // Type-safe enum usage
}
```

## Integration with I18nProvider

The hook respects the application's locale context via the optional `locale` parameter. For automatic locale detection from `useI18n()`, wrap the component:

```tsx
import { useI18n } from '@/i18n/I18nProvider';
import { useStatusConfig } from '@/lib/translatable-enums';

function MyComponent() {
  const { locale } = useI18n();
  const config = useStatusConfig({ locale: locale as 'en' | 'es' });
  
  return (
    <Badge variant={config.invoiceStatus.PAID.variant}>
      {config.invoiceStatus.PAID.label}
    </Badge>
  );
}
```

## Migration Guide: Replacing Inline Configs

### Before (Old Pattern - Avoid)
```tsx
function invoiceStatusConfig(status: string, isEs: boolean) {
  const config: Record<string, { variant: "default" | "secondary"; label: string }> = {
    DRAFT: { variant: "secondary", label: isEs ? "Borrador" : "Draft" },
    PAID: { variant: "success", label: isEs ? "Pagada" : "Paid" },
  };
  return config[status];
}
```

### After (New Pattern - Preferred)
```tsx
import { useStatusConfig, InvoiceStatus, getEnumLabel, getEnumVariant } from '@/lib/translatable-enums';

function MyComponent() {
  const config = useStatusConfig({ locale: 'es' });
  const status = InvoiceStatus.PAID;
  
  return (
    <Badge variant={getEnumVariant(status, config.invoiceStatus)}>
      {getEnumLabel(status, config.invoiceStatus, 'es')}
    </Badge>
  );
}
```

## Performance Considerations

- **Memoized**: The hook uses `useMemo` to prevent unnecessary recalculations
- **Locale-dependent**: Only re-memoizes when the `locale` parameter changes
- **Efficient**: Helper functions don't trigger re-renders on their own

## Example: Risk Assessment Badge

```tsx
import { useStatusConfig, RiskLevel } from '@/lib/translatable-enums';
import { Badge } from '@/components/ui/badge';

interface RiskBadgeProps {
  level: RiskLevel;
  locale?: 'en' | 'es';
}

export function RiskBadge({ level, locale = 'en' }: RiskBadgeProps) {
  const config = useStatusConfig({ locale });
  const riskConfig = config.riskLevel[level];
  const Icon = riskConfig.icon;
  
  return (
    <Badge 
      variant={riskConfig.variant}
      className={`${riskConfig.backgroundColor} ${riskConfig.color}`}
    >
      {Icon && <Icon className="w-3 h-3 mr-1" />}
      {riskConfig.label}
    </Badge>
  );
}
```

## Example: Status Select Dropdown

```tsx
import { useStatusConfig, InvoiceStatus } from '@/lib/translatable-enums';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export function InvoiceStatusSelect() {
  const config = useStatusConfig({ locale: 'es' });
  
  return (
    <Select>
      <SelectTrigger>
        <SelectValue placeholder="Select status" />
      </SelectTrigger>
      <SelectContent>
        {Object.entries(config.invoiceStatus).map(([key, cfg]) => (
          <SelectItem key={key} value={key}>
            {cfg.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
```

## Type Safety Example

```tsx
import { 
  useStatusConfig, 
  InvoiceStatus, 
  BookingStatus,
  type EnumConfig 
} from '@/lib/translatable-enums';

// Type-safe function that accepts only valid invoice statuses
function getInvoiceColor(status: InvoiceStatus, config: Record<InvoiceStatus, EnumConfig>): string {
  return config[status].color;
}

// Usage
const config = useStatusConfig();
const color = getInvoiceColor(InvoiceStatus.PAID, config.invoiceStatus); // ✅ OK
const badColor = getInvoiceColor(BookingStatus.CONFIRMED, config.invoiceStatus); // ❌ Error: BookingStatus is not assignable to InvoiceStatus
```

## Checklist for Migration

When refactoring existing pages to use `useStatusConfig()`:

- [ ] Import `useStatusConfig` and enum types
- [ ] Remove inline config functions
- [ ] Replace status labels with `config.enumType[status].label`
- [ ] Replace badge variants with `config.enumType[status].variant`
- [ ] Replace color classes with `config.enumType[status].color`
- [ ] Add optional Lucide icons from `config.enumType[status].icon`
- [ ] Test with both English and Spanish locales
- [ ] Update component tests to pass config via props

## Related Files

- **Definition**: `/frontend/src/lib/translatable-enums.ts`
- **I18n Catalogs**: `/frontend/src/i18n/catalogs.ts`
- **I18n Hooks**: `/frontend/src/i18n/hooks.ts`
- **I18n Provider**: `/frontend/src/i18n/I18nProvider.tsx`

---

For detailed configuration values, see the source code comments in `translatable-enums.ts`.
