const GEO_DATA = [
    {
        code: "ES",
        name: "Spain",
        states: [
            { code: "AN", name: "Andalusia", cities: ["Algeciras", "Almeria", "Cadiz", "Malaga", "Seville"] },
            { code: "CT", name: "Catalonia", cities: ["Barcelona", "Girona", "Lleida", "Tarragona"] },
            { code: "MD", name: "Madrid", cities: ["Madrid", "Getafe", "Alcobendas", "Alcorcon"] },
            { code: "VC", name: "Valencian Community", cities: ["Valencia", "Alicante", "Castellon de la Plana"] },
            { code: "BI", name: "Basque Country", cities: ["Bilbao", "Vitoria-Gasteiz", "San Sebastian"] },
            { code: "GA", name: "Galicia", cities: ["A Coruna", "Vigo", "Ferrol", "Santiago de Compostela"] },
            { code: "CM", name: "Castile-La Mancha", cities: ["Albacete", "Ciudad Real", "Toledo"] },
            { code: "CL", name: "Castile and Leon", cities: ["Burgos", "Leon", "Salamanca", "Valladolid", "Zamora"] },
            { code: "AR", name: "Aragon", cities: ["Zaragoza", "Huesca", "Teruel"] },
            { code: "IB", name: "Balearic Islands", cities: ["Palma"] },
            { code: "CN", name: "Canary Islands", cities: ["Las Palmas de Gran Canaria", "Santa Cruz de Tenerife"] },
            { code: "MU", name: "Murcia", cities: ["Murcia", "Cartagena"] },
            { code: "NA", name: "Navarre", cities: ["Pamplona"] },
            { code: "RI", name: "La Rioja", cities: ["Logrono"] },
            { code: "AS", name: "Asturias", cities: ["Oviedo", "Gijon"] },
            { code: "CB", name: "Cantabria", cities: ["Santander"] },
        ],
    },
    {
        code: "PT",
        name: "Portugal",
        states: [
            { code: "LI", name: "Lisbon", cities: ["Lisbon", "Loures", "Sintra"] },
            { code: "PO", name: "Porto", cities: ["Porto", "Matosinhos"] },
            { code: "SA", name: "Setubal", cities: ["Setubal", "Sines"] },
        ],
    },
    {
        code: "FR",
        name: "France",
        states: [
            { code: "IDF", name: "Ile-de-France", cities: ["Paris", "Le Havre", "Roissy"] },
            { code: "PAC", name: "Provence-Alpes-Cote d'Azur", cities: ["Marseille", "Nice", "Toulon"] },
        ],
    },
    {
        code: "DE",
        name: "Germany",
        states: [
            { code: "HH", name: "Hamburg", cities: ["Hamburg"] },
            { code: "NRW", name: "North Rhine-Westphalia", cities: ["Dusseldorf", "Cologne", "Dortmund"] },
            { code: "BE", name: "Berlin", cities: ["Berlin"] },
        ],
    },
    {
        code: "NL",
        name: "Netherlands",
        states: [
            { code: "ZH", name: "South Holland", cities: ["Rotterdam", "The Hague"] },
            { code: "NH", name: "North Holland", cities: ["Amsterdam", "Tata Steel IJmuiden"] },
        ],
    },
    {
        code: "IT",
        name: "Italy",
        states: [
            { code: "LOM", name: "Lombardy", cities: ["Milan", "Bergamo"] },
            { code: "LIG", name: "Liguria", cities: ["Genoa"] },
        ],
    },
    {
        code: "US",
        name: "United States",
        states: [
            { code: "CA", name: "California", cities: ["Los Angeles", "Long Beach", "Oakland"] },
            { code: "NJ", name: "New Jersey", cities: ["Newark", "Jersey City"] },
            { code: "TX", name: "Texas", cities: ["Houston", "Dallas"] },
        ],
    },
];
const COUNTRY_BY_CODE = new Map(GEO_DATA.map((country) => [country.code, country]));
export function getAllCountries() {
    return GEO_DATA.map((country) => ({ code: country.code, name: country.name }));
}
export function getStatesForCountry(countryCode) {
    const country = COUNTRY_BY_CODE.get(countryCode);
    return country?.states.map((state) => ({ code: state.code, name: state.name })) ?? [];
}
export function getCitiesForState(countryCode, stateCode) {
    const country = COUNTRY_BY_CODE.get(countryCode);
    return country?.states.find((state) => state.code === stateCode)?.cities ?? [];
}
