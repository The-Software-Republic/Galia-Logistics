#!/usr/bin/env node

import http from 'http';
import { URL } from 'url';

const API_URL = 'http://localhost:8085/api';

// Carriers data with roles and fleet types
const carriers = [
  // Global Container Lines
  {
    entity_type: 'COMPANY',
    name: 'Maersk',
    legal_name: 'A.P. Moller - Maersk A/S',
    trade_name: 'Maersk',
    tax_id: 'DK28451709',
    vat_number: 'DK28451709',
    scac: 'MAE',
    iata_code: 'AE',
    website: 'https://www.maersk.com',
    email: 'contact@maersk.com',
    phone: '+45 3313 3313',
    country: 'Denmark',
    state_province: 'Capital Region',
    city: 'Copenhagen',
    postal_code: '2100',
    address: 'Nordhavnen 19, DK-2100 Copenhagen',
    roles: ['CARRIER'],
    fleet_type: ['container', 'breakbulk'],
    imo_number: '8656629'
  },
  {
    entity_type: 'COMPANY',
    name: 'CMA CGM',
    legal_name: 'CMA CGM S.A.',
    trade_name: 'CMA CGM',
    tax_id: 'FR96578429329',
    vat_number: 'FR96578429329',
    scac: 'CMA',
    iata_code: 'CG',
    website: 'https://www.cma-cgm.com',
    email: 'contact@cma-cgm.com',
    phone: '+33 (0)4 88 66 60 60',
    country: 'France',
    state_province: 'Provence-Alpes-Côte d\'Azur',
    city: 'Marseille',
    postal_code: '13000',
    address: '4 Quai d\'Arenc, CS 90009, 13235 Marseille Cedex 02',
    roles: ['CARRIER'],
    fleet_type: ['container', 'breakbulk', 'ro-ro'],
    imo_number: '8402474'
  },
  {
    entity_type: 'COMPANY',
    name: 'HAPAG-LLOYD',
    legal_name: 'Hapag-Lloyd AG',
    trade_name: 'HAPAG-LLOYD',
    tax_id: 'DE0006070006',
    vat_number: 'DE0006070006',
    scac: 'HLCU',
    iata_code: 'HL',
    website: 'https://www.hapag-lloyd.com',
    email: 'contact@hapag-lloyd.com',
    phone: '+49 (0)40 3001 0',
    country: 'Germany',
    state_province: 'Hamburg',
    city: 'Hamburg',
    postal_code: '20095',
    address: 'Ballindastraße 35, 20095 Hamburg',
    roles: ['CARRIER'],
    fleet_type: ['container', 'breakbulk'],
    imo_number: '8201946'
  },
  {
    entity_type: 'COMPANY',
    name: 'ONE',
    legal_name: 'Ocean Network Express Pte. Ltd.',
    trade_name: 'ONE',
    tax_id: 'SG201605001R',
    vat_number: 'SG201605001R',
    scac: 'ONE',
    iata_code: 'ON',
    website: 'https://www.one-line.com',
    email: 'contact@one-line.com',
    phone: '+65 6546 7788',
    country: 'Singapore',
    state_province: '',
    city: 'Singapore',
    postal_code: '018957',
    address: '450 Jalan Ahmad Ibrahim, Singapore 018957',
    roles: ['CARRIER'],
    fleet_type: ['container'],
    imo_number: '9609098'
  },
  {
    entity_type: 'COMPANY',
    name: 'Evergreen',
    legal_name: 'Evergreen Marine Corporation',
    trade_name: 'Evergreen',
    tax_id: 'TW80146015',
    vat_number: 'TW80146015',
    scac: 'EMC',
    iata_code: 'EG',
    website: 'https://www.evergreen-line.com',
    email: 'contact@evergreen-line.com',
    phone: '+886 2 2719 6688',
    country: 'Taiwan',
    state_province: '',
    city: 'Taipei',
    postal_code: '10694',
    address: '166 Minsheng E. Road, Taipei',
    roles: ['CARRIER'],
    fleet_type: ['container'],
    imo_number: '8321034'
  },
  {
    entity_type: 'COMPANY',
    name: 'ZIM',
    legal_name: 'Zim Integrated Shipping Services Ltd.',
    trade_name: 'ZIM',
    tax_id: 'IL515107360',
    vat_number: 'IL515107360',
    scac: 'ZIM',
    iata_code: 'ZI',
    website: 'https://www.zim.com',
    email: 'contact@zim.com',
    phone: '+972 3 6298111',
    country: 'Israel',
    state_province: 'Tel Aviv District',
    city: 'Ramat Gan',
    postal_code: '5256701',
    address: 'Ramat Gan Port, Israel',
    roles: ['CARRIER'],
    fleet_type: ['container'],
    imo_number: '9676289'
  },
  // Local Carriers
  {
    entity_type: 'COMPANY',
    name: 'Schiber',
    legal_name: 'Schiber S.A.',
    trade_name: 'Schiber',
    tax_id: 'ES12345678A',
    vat_number: 'ES12345678A',
    scac: 'SCHB',
    iata_code: 'SC',
    website: 'https://www.schiber.es',
    email: 'contact@schiber.es',
    phone: '+34 93 000 0000',
    country: 'Spain',
    state_province: 'Catalonia',
    city: 'Barcelona',
    postal_code: '08002',
    address: 'Avenida del Puerto 15, Barcelona',
    roles: ['CARRIER'],
    fleet_type: ['breakbulk', 'ro-ro'],
    imo_number: '8714425'
  },
  {
    entity_type: 'COMPANY',
    name: 'Grupo Bertolini',
    legal_name: 'Grupo Bertolini S.A.',
    trade_name: 'Grupo Bertolini',
    tax_id: 'AR20120345678',
    vat_number: 'AR20120345678',
    scac: 'BERT',
    iata_code: 'GB',
    website: 'https://www.grupobertolini.com.ar',
    email: 'contact@grupobertolini.com.ar',
    phone: '+54 11 4342 8500',
    country: 'Argentina',
    state_province: 'Buenos Aires',
    city: 'Buenos Aires',
    postal_code: 'B1636',
    address: 'Av. Paseo Colón 600, Buenos Aires',
    roles: ['CARRIER'],
    fleet_type: ['container', 'breakbulk'],
    imo_number: '9452631'
  },
  // Additional container lines for diversity
  {
    entity_type: 'COMPANY',
    name: 'MSC',
    legal_name: 'Mediterranean Shipping Company S.A.',
    trade_name: 'MSC',
    tax_id: 'CH556740949',
    vat_number: 'CH556740949',
    scac: 'MSC',
    iata_code: 'MS',
    website: 'https://www.msc.com',
    email: 'contact@msc.com',
    phone: '+41 43 211 6666',
    country: 'Switzerland',
    state_province: 'Zurich',
    city: 'Geneva',
    postal_code: '1202',
    address: 'Chemin de Blandonnet 8, 1214 Vernier, Geneva',
    roles: ['CARRIER'],
    fleet_type: ['container', 'breakbulk'],
    imo_number: '8224872'
  },
  {
    entity_type: 'COMPANY',
    name: 'COSCO Shipping',
    legal_name: 'China COSCO Shipping Co., Ltd.',
    trade_name: 'COSCO',
    tax_id: 'CN87530000105171A000',
    vat_number: 'CN87530000105171A000',
    scac: 'COSU',
    iata_code: 'CX',
    website: 'https://www.cosco.com',
    email: 'contact@cosco.com',
    phone: '+86 10 5288 6688',
    country: 'China',
    state_province: 'Fujian',
    city: 'Shanghai',
    postal_code: '200120',
    address: 'COSCO Square, 1919 Lujiazui Ring Road, Shanghai',
    roles: ['CARRIER'],
    fleet_type: ['container'],
    imo_number: '9398656'
  },
  {
    entity_type: 'COMPANY',
    name: 'Matson',
    legal_name: 'Matson Navigation Company Inc.',
    trade_name: 'Matson',
    tax_id: 'US941516849',
    vat_number: 'US941516849',
    scac: 'MTSN',
    iata_code: 'MT',
    website: 'https://www.matson.com',
    email: 'contact@matson.com',
    phone: '+1 (510) 628-4000',
    country: 'United States',
    state_province: 'California',
    city: 'Oakland',
    postal_code: '94607',
    address: 'Matson Building, 2800 N Harbor Drive, Oakland, CA',
    roles: ['CARRIER'],
    fleet_type: ['container', 'ro-ro'],
    imo_number: '8622052'
  },
  {
    entity_type: 'COMPANY',
    name: 'Pacific International Lines',
    legal_name: 'Pacific International Lines Limited',
    trade_name: 'PIL',
    tax_id: 'SG198201768E',
    vat_number: 'SG198201768E',
    scac: 'PIL',
    iata_code: 'PL',
    website: 'https://www.pilship.com',
    email: 'contact@pilship.com',
    phone: '+65 6885 5500',
    country: 'Singapore',
    state_province: '',
    city: 'Singapore',
    postal_code: '018957',
    address: '101 Cecil Street, #10-00, Singapore 069534',
    roles: ['CARRIER'],
    fleet_type: ['container', 'breakbulk'],
    imo_number: '9322500'
  }
];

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
          try {
            const parsed = responseData ? JSON.parse(responseData) : {};
            resolve({ status: res.statusCode, data: parsed });
          } catch {
            resolve({ status: res.statusCode, data: responseData });
          }
        } else {
          reject({ status: res.statusCode, data: responseData });
        }
      });
    });

    req.on('error', reject);
    req.write(bodyStr);
    req.end();
  });
}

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
          try {
            const parsed = responseData ? JSON.parse(responseData) : {};
            resolve({ status: res.statusCode, data: parsed });
          } catch {
            resolve({ status: res.statusCode, data: responseData });
          }
        } else {
          reject({ status: res.statusCode, data: responseData });
        }
      });
    });

    req.on('error', reject);
    req.end();
  });
}

async function getAuthToken() {
  try {
    const response = await post('/auth/token/', {
      username: 'root',
      password: 'demo'
    });
    return response.data.access;
  } catch (error) {
    console.error('Failed to authenticate:', error);
    throw error;
  }
}

async function getCarrierRole(token) {
  try {
    const authHeaders = {
      'Authorization': `Bearer ${token}`
    };
    const response = await get('/party-roles/?code=carrier', authHeaders);
    if (response.data.results && response.data.results.length > 0) {
      return response.data.results[0].id;
    }
    console.warn('Warning: CARRIER role not found, will attempt to create parties without role assignment');
    return null;
  } catch (error) {
    console.warn('Warning: Could not fetch CARRIER role:', error.status);
    return null;
  }
}

async function createCarriers(token, carrierRoleId) {
  const results = [];
  const authHeaders = {
    'Authorization': `Bearer ${token}`
  };

  console.log('Creating carrier parties...\n');

  for (const carrier of carriers) {
    try {
      // Prepare party data
      const partyData = {
        entity_type: carrier.entity_type,
        name: carrier.name,
        legal_name: carrier.legal_name,
        trade_name: carrier.trade_name,
        tax_id: carrier.tax_id,
        vat_number: carrier.vat_number,
        scac: carrier.scac,
        iata_code: carrier.iata_code,
        website: carrier.website,
        email: carrier.email,
        phone: carrier.phone,
        country: carrier.country,
        state_province: carrier.state_province,
        city: carrier.city,
        postal_code: carrier.postal_code,
        address: carrier.address,
        is_active: true,
        roles: carrierRoleId ? [carrierRoleId] : []
      };

      const response = await post('/parties/', partyData, authHeaders);

      const createdParty = response.data;
      const result = {
        party_id: createdParty.id,
        name: createdParty.name,
        imo: carrier.imo_number,
        type: carrier.fleet_type.join(', '),
        status: '✓'
      };

      results.push(result);
      console.log(`✓ Created ${carrier.name}`);
      console.log(`  ID: ${createdParty.id}`);
      console.log(`  IMO: ${carrier.imo_number}`);
      console.log(`  Fleet Type: ${carrier.fleet_type.join(', ')}`);
      console.log();

    } catch (error) {
      const result = {
        name: carrier.name,
        imo: carrier.imo_number,
        type: carrier.fleet_type.join(', '),
        status: '✗',
        error: error.status
      };
      results.push(result);
      console.error(`✗ Failed to create ${carrier.name}: ${error.status}`);
    }
  }

  return results;
}

(async () => {
  try {
    console.log('=== Carrier Creation Script ===\n');
    console.log('Authenticating...');
    const token = await getAuthToken();
    console.log('Authentication successful!\n');

    console.log('Fetching CARRIER role...');
    const carrierRoleId = await getCarrierRole(token);
    if (carrierRoleId) {
      console.log(`Found CARRIER role: ${carrierRoleId}\n`);
    }

    const results = await createCarriers(token, carrierRoleId);

    console.log('\n=== CREATION SUMMARY ===');
    const successful = results.filter(r => r.status === '✓').length;
    const failed = results.filter(r => r.status === '✗').length;
    console.log(`Total carriers created: ${successful}/${carriers.length}`);
    console.log(`Failed: ${failed}\n`);

    console.log('=== CARRIER REFERENCE TABLE ===');
    console.log('party_id\t\t\t\t\tname\t\t\t\tIMO\t\ttype');
    console.log('-'.repeat(120));
    results.forEach(r => {
      if (r.status === '✓') {
        console.log(`${r.party_id}\t${r.name.padEnd(20)}\t${r.imo}\t${r.type}`);
      }
    });

  } catch (error) {
    console.error('Fatal error:', error);
    process.exit(1);
  }
})();
