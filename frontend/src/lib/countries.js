// ISO 3166-1 alpha-2 codes grouped by continent/region (freight-forwarder oriented).
// Names are resolved at runtime via Intl.DisplayNames — no need to store them.
export const COUNTRIES_BY_CONTINENT = {
    "Europe": [
        "AL", "AD", "AT", "BY", "BE", "BA", "BG", "HR", "CY", "CZ", "DK", "EE", "FI",
        "FR", "DE", "GR", "HU", "IS", "IE", "IT", "LV", "LI", "LT", "LU", "MT", "MD",
        "MC", "ME", "NL", "MK", "NO", "PL", "PT", "RO", "RU", "SM", "RS", "SK", "SI",
        "ES", "SE", "CH", "UA", "GB", "VA",
    ],
    "North America": [
        "CA", "US", "MX", "GL",
    ],
    "Central America & Caribbean": [
        "AG", "AI", "AW", "BS", "BB", "BZ", "BM", "VG", "KY", "CR", "CU", "CW", "DM",
        "DO", "SV", "GD", "GP", "GT", "HT", "HN", "JM", "MQ", "MS", "NI", "PA", "PR",
        "KN", "LC", "VC", "SX", "TT", "TC", "VI",
    ],
    "South America": [
        "AR", "BO", "BR", "CL", "CO", "EC", "FK", "GF", "GY", "PY", "PE", "SR", "UY", "VE",
    ],
    "Africa": [
        "DZ", "AO", "BJ", "BW", "BF", "BI", "CM", "CV", "CF", "TD", "KM", "CG", "CD",
        "CI", "DJ", "EG", "GQ", "ER", "ET", "GA", "GM", "GH", "GN", "GW", "KE", "LS",
        "LR", "LY", "MG", "MW", "ML", "MR", "MU", "MA", "MZ", "NA", "NE", "NG", "RW",
        "ST", "SN", "SC", "SL", "SO", "ZA", "SS", "SD", "SZ", "TZ", "TG", "TN", "UG",
        "ZM", "ZW",
    ],
    "Middle East": [
        "BH", "IR", "IQ", "IL", "JO", "KW", "LB", "OM", "PS", "QA", "SA", "SY", "TR",
        "AE", "YE",
    ],
    "Asia": [
        "AF", "AM", "AZ", "BD", "BT", "BN", "KH", "CN", "GE", "HK", "IN", "ID", "JP",
        "KZ", "KG", "LA", "MO", "MY", "MV", "MN", "MM", "NP", "KP", "PK", "PH", "SG",
        "KR", "LK", "TW", "TJ", "TH", "TM", "UZ", "VN",
    ],
    "Oceania": [
        "AU", "FJ", "PF", "GU", "KI", "MH", "FM", "NC", "NZ", "PG", "WS", "SB", "TO",
        "VU",
    ],
};
const regionNames = typeof Intl !== "undefined" && "DisplayNames" in Intl
    ? new Intl.DisplayNames(["es"], { type: "region" })
    : null;
export function countryName(code) {
    try {
        return regionNames?.of(code) ?? code;
    }
    catch {
        return code;
    }
}
export const CONTINENT_ORDER = Object.keys(COUNTRIES_BY_CONTINENT);
