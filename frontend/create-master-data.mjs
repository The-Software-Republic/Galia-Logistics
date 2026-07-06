#!/usr/bin/env node

import http from 'http';
import { URL } from 'url';

const API_URL = 'http://localhost:8085/api';

// Master data to create
const data = {
  currencies: [
    { code: 'EUR', name: 'Euro', symbol: '€', is_active: true },
    { code: 'USD', name: 'US Dollar', symbol: '$', is_active: true },
    { code: 'GBP', name: 'British Pound', symbol: '£', is_active: true },
    { code: 'CNY', name: 'Chinese Yuan', symbol: '¥', is_active: true },
    { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$', is_active: true }
  ],
  incoterms: [
    { code: 'FOB', name: 'Free on Board', mode_scope: 'ALL', seller_risk: 'NONE', buyer_risk: 'ALL', seller_pays: true, is_active: true },
    { code: 'CIF', name: 'Cost, Insurance and Freight', mode_scope: 'SEA', seller_risk: 'NONE', buyer_risk: 'NONE', seller_pays: true, is_active: true },
    { code: 'DDP', name: 'Delivered Duty Paid', mode_scope: 'ALL', seller_risk: 'ALL', buyer_risk: 'NONE', seller_pays: true, is_active: true },
    { code: 'DAP', name: 'Delivered at Place', mode_scope: 'ALL', seller_risk: 'PARTIAL', buyer_risk: 'PARTIAL', seller_pays: true, is_active: true }
  ],
  containerTypes: [
    { iso_code: '20HC', name: '20 ft High Cube', teu_equivalent: 1, is_reefer: false, is_special: false, max_payload_kg: 22000, internal_volume_m3: 33.2, is_active: true },
    { iso_code: '40HC', name: '40 ft High Cube', teu_equivalent: 2, is_reefer: false, is_special: false, max_payload_kg: 29500, internal_volume_m3: 67.7, is_active: true },
    { iso_code: '40FR', name: '40 ft Flat Rack', teu_equivalent: 2, is_reefer: false, is_special: true, max_payload_kg: 30000, internal_volume_m3: 0, is_active: true },
    { iso_code: '45HC', name: '45 ft High Cube', teu_equivalent: 2.25, is_reefer: false, is_special: false, max_payload_kg: 33000, internal_volume_m3: 86, is_active: true }
  ],
  packageTypes: [
    { code: 'BOX', name: 'Box', is_stackable: true, is_dangerous_compatible: false, is_active: true },
    { code: 'PALLET', name: 'Pallet', is_stackable: true, is_dangerous_compatible: false, is_active: true },
    { code: 'CRATE', name: 'Crate', is_stackable: false, is_dangerous_compatible: false, is_active: true }
  ]
};

const endpoints = {
  currencies: '/currencies/',
  incoterms: '/incoterms/',
  containerTypes: '/container-types/',
  packageTypes: '/package-types/'
};

function post(path, body, headers = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(API_URL + path);
    const bodyStr = JSON.stringify(body);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(bodyStr),
        ...headers
      }
    };

    const req = http.request(options, (res) => {
      let responseData = '';
      res.on('data', (chunk) => { responseData += chunk; });
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve({ status: res.statusCode, data: responseData });
        } else {
          reject({ status: res.statusCode, data: responseData, error: res.statusCode >= 400 ? JSON.parse(responseData) : responseData });
        }
      });
    });

    req.on('error', reject);
    req.write(bodyStr);
    req.end();
  });
}

async function getAuthToken() {
  try {
    const response = await post('/auth/token/', {
      username: 'root',
      password: 'demo'
    });
    const data = JSON.parse(response.data);
    return data.access;
  } catch (error) {
    console.error('Failed to authenticate:', error);
    throw error;
  }
}

async function createMasterData(token) {
  const results = {
    currencies: 0,
    incoterms: 0,
    containerTypes: 0,
    packageTypes: 0
  };

  const authHeaders = {
    'Authorization': `Bearer ${token}`
  };

  console.log('Creating master data...\n');

  // Currencies
  console.log('Creating currencies...');
  for (const currency of data.currencies) {
    try {
      await post(endpoints.currencies, currency, authHeaders);
      results.currencies++;
      console.log(`✓ Created ${currency.code}`);
    } catch (error) {
      console.error(`✗ Failed to create ${currency.code}:`, error.status, error.error || '');
    }
  }

  // Incoterms
  console.log('\nCreating incoterms...');
  for (const incoterm of data.incoterms) {
    try {
      await post(endpoints.incoterms, incoterm, authHeaders);
      results.incoterms++;
      console.log(`✓ Created ${incoterm.code}`);
    } catch (error) {
      console.error(`✗ Failed to create ${incoterm.code}:`, error.status);
    }
  }

  // Container Types
  console.log('\nCreating container types...');
  for (const containerType of data.containerTypes) {
    try {
      await post(endpoints.containerTypes, containerType, authHeaders);
      results.containerTypes++;
      console.log(`✓ Created ${containerType.code}`);
    } catch (error) {
      console.error(`✗ Failed to create ${containerType.code}:`, error.status);
    }
  }

  // Package Types
  console.log('\nCreating package types...');
  for (const packageType of data.packageTypes) {
    try {
      await post(endpoints.packageTypes, packageType, authHeaders);
      results.packageTypes++;
      console.log(`✓ Created ${packageType.code}`);
    } catch (error) {
      console.error(`✗ Failed to create ${packageType.code}:`, error.status);
    }
  }

  return results;
}

(async () => {
  try {
    console.log('Authenticating...');
    const token = await getAuthToken();
    console.log('Authentication successful!\n');

    const results = await createMasterData(token);

    console.log('\n=== SUMMARY ===');
    console.log(`Currencies created: ${results.currencies}`);
    console.log(`Incoterms created: ${results.incoterms}`);
    console.log(`Container Types created: ${results.containerTypes}`);
    console.log(`Package Types created: ${results.packageTypes}`);
    console.log(`Total created: ${results.currencies + results.incoterms + results.containerTypes + results.packageTypes}`);
  } catch (error) {
    console.error('Fatal error:', error);
    process.exit(1);
  }
})();
