#!/usr/bin/env node

import http from 'http';
import { URL } from 'url';

const API_URL = 'http://localhost:8085/api';

function get(path, headers = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(API_URL + path);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...headers
      }
    };

    const req = http.request(options, (res) => {
      let responseData = '';
      res.on('data', (chunk) => { responseData += chunk; });
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve({ status: res.statusCode, data: JSON.parse(responseData) });
        } else {
          reject({ status: res.statusCode, data: responseData });
        }
      });
    });

    req.on('error', reject);
    req.end();
  });
}

async function verifyMasterData() {
  console.log('Verifying master data in the system...\n');

  const results = {
    currencies: { required: ['EUR', 'USD', 'GBP', 'CNY', 'SGD'], found: 0 },
    incoterms: { required: ['FOB', 'CIF', 'DDP', 'DAP'], found: 0 },
    containerTypes: { required: ['20HC', '40HC', '40FR', '45HC'], found: 0 },
    packageTypes: { required: ['BOX', 'PALLET', 'CRATE'], found: 0 }
  };

  // Check currencies
  console.log('Currencies:');
  try {
    const response = await get('/currencies/');
    const currencies = response.data.results || [];
    results.currencies.found = currencies.filter(c => results.currencies.required.includes(c.code)).length;
    for (const currency of currencies.filter(c => results.currencies.required.includes(c.code))) {
      console.log(`✓ ${currency.code} - ${currency.name}`);
    }
  } catch (error) {
    console.error('✗ Failed to fetch currencies');
  }

  // Check incoterms
  console.log('\nIncoterms:');
  try {
    const response = await get('/incoterms/');
    const incoterms = response.data.results || [];
    results.incoterms.found = incoterms.filter(i => results.incoterms.required.includes(i.code)).length;
    for (const incoterm of incoterms.filter(i => results.incoterms.required.includes(i.code))) {
      console.log(`✓ ${incoterm.code} - ${incoterm.name}`);
    }
  } catch (error) {
    console.error('✗ Failed to fetch incoterms');
  }

  // Check container types
  console.log('\nContainer Types:');
  try {
    const response = await get('/container-types/');
    const containerTypes = response.data.results || [];
    results.containerTypes.found = containerTypes.filter(c => results.containerTypes.required.includes(c.iso_code)).length;
    for (const container of containerTypes.filter(c => results.containerTypes.required.includes(c.iso_code))) {
      console.log(`✓ ${container.iso_code} - ${container.name}`);
    }
  } catch (error) {
    console.error('✗ Failed to fetch container types');
  }

  // Check package types
  console.log('\nPackage Types:');
  try {
    const response = await get('/package-types/');
    const packageTypes = response.data.results || [];
    results.packageTypes.found = packageTypes.filter(p => results.packageTypes.required.includes(p.code)).length;
    for (const pkg of packageTypes.filter(p => results.packageTypes.required.includes(p.code))) {
      console.log(`✓ ${pkg.code} - ${pkg.name}`);
    }
  } catch (error) {
    console.error('✗ Failed to fetch package types');
  }

  return results;
}

(async () => {
  try {
    const results = await verifyMasterData();

    console.log('\n=== SUMMARY ===');
    console.log(`Currencies created: ${results.currencies.found}`);
    console.log(`Incoterms created: ${results.incoterms.found}`);
    console.log(`Container Types created: ${results.containerTypes.found}`);
    console.log(`Package Types created: ${results.packageTypes.found}`);
    console.log(`Total created: ${results.currencies.found + results.incoterms.found + results.containerTypes.found + results.packageTypes.found}`);
  } catch (error) {
    console.error('Fatal error:', error);
    process.exit(1);
  }
})();
