#!/usr/bin/env node

import http from 'http';
import { URL } from 'url';

const API_URL = 'http://localhost:8085/api';

// 20 SUPPLIER parties: raw materials, packaging, logistics providers
const suppliers = [
  // Raw Material Suppliers - Chinese Manufacturers (5)
  {
    name: 'Shandong Yongsheng Plastics Co., Ltd',
    legal_name: 'Shandong Yongsheng Plastics Co., Ltd',
    entity_type: 'COMPANY',
    role_taxonomy: 'supplier',
    country: 'CN',
    city: 'Qingdao',
    website: 'https://www.yongshengplastics.com',
    email: 'sales@yongshengplastics.com.cn',
    phone: '+86-532-8888-1234',
    billing_profile: 'STANDARD',
    is_active: true,
    type: 'raw_material_supplier'
  },
  {
    name: 'Jiangsu Huaxing Chemicals Co., Ltd',
    legal_name: 'Jiangsu Huaxing Chemicals Co., Ltd',
    entity_type: 'COMPANY',
    role_taxonomy: 'supplier',
    country: 'CN',
    city: 'Nanjing',
    website: 'https://www.huaxingchemicals.cn',
    email: 'export@huaxingchemicals.cn',
    phone: '+86-25-5555-9876',
    billing_profile: 'STANDARD',
    is_active: true,
    type: 'raw_material_supplier'
  },
  {
    name: 'Shanghai Textile Manufacturing Group',
    legal_name: 'Shanghai Textile Manufacturing Group Co., Ltd',
    entity_type: 'COMPANY',
    role_taxonomy: 'supplier',
    country: 'CN',
    city: 'Shanghai',
    website: 'https://www.shtm-group.com',
    email: 'procurement@shtm-group.com',
    phone: '+86-21-6888-7777',
    billing_profile: 'STANDARD',
    is_active: true,
    type: 'raw_material_supplier'
  },
  {
    name: 'Guangdong Sunrise Rubber Products',
    legal_name: 'Guangdong Sunrise Rubber Products Co., Ltd',
    entity_type: 'COMPANY',
    role_taxonomy: 'supplier',
    country: 'CN',
    city: 'Shenzhen',
    website: 'https://www.sunrisrubber.com',
    email: 'sales@sunriserubber.com.cn',
    phone: '+86-755-2699-5544',
    billing_profile: 'STANDARD',
    is_active: true,
    type: 'raw_material_supplier'
  },
  {
    name: 'Zhejiang Greentech Electronics Ltd',
    legal_name: 'Zhejiang Greentech Electronics Limited',
    entity_type: 'COMPANY',
    role_taxonomy: 'supplier',
    country: 'CN',
    city: 'Hangzhou',
    website: 'https://www.greentech-sz.com',
    email: 'export@greentech-sz.com',
    phone: '+86-571-8976-3333',
    billing_profile: 'STANDARD',
    is_active: true,
    type: 'raw_material_supplier'
  },
  // Raw Material Suppliers - European Industrial (5)
  {
    name: 'BASF SE - Supply Chain Solutions',
    legal_name: 'BASF SE',
    entity_type: 'COMPANY',
    role_taxonomy: 'supplier',
    country: 'DE',
    city: 'Ludwigshafen',
    website: 'https://www.basf.com',
    email: 'logistics@basf.com',
    phone: '+49-621-60-99999',
    billing_profile: 'STANDARD',
    is_active: true,
    type: 'raw_material_supplier'
  },
  {
    name: 'Evonik Industries AG',
    legal_name: 'Evonik Industries Aktiengesellschaft',
    entity_type: 'COMPANY',
    role_taxonomy: 'supplier',
    country: 'DE',
    city: 'Essen',
    website: 'https://www.evonik.com',
    email: 'procurement@evonik.com',
    phone: '+49-201-173-0',
    billing_profile: 'STANDARD',
    is_active: true,
    type: 'raw_material_supplier'
  },
  {
    name: 'Covestro AG',
    legal_name: 'Covestro Aktiengesellschaft',
    entity_type: 'COMPANY',
    role_taxonomy: 'supplier',
    country: 'DE',
    city: 'Leverkusen',
    website: 'https://www.covestro.com',
    email: 'logistics@covestro.com',
    phone: '+49-214-6009-0',
    billing_profile: 'STANDARD',
    is_active: true,
    type: 'raw_material_supplier'
  },
  {
    name: 'Arkema France SAS',
    legal_name: 'Arkema France',
    entity_type: 'COMPANY',
    role_taxonomy: 'supplier',
    country: 'FR',
    city: 'Colombes',
    website: 'https://www.arkema.com',
    email: 'supply@arkema.com',
    phone: '+33-1-4910-5000',
    billing_profile: 'STANDARD',
    is_active: true,
    type: 'raw_material_supplier'
  },
  {
    name: 'Clariant AG',
    legal_name: 'Clariant AG',
    entity_type: 'COMPANY',
    role_taxonomy: 'supplier',
    country: 'CH',
    city: 'Muttenz',
    website: 'https://www.clariant.com',
    email: 'sales@clariant.com',
    phone: '+41-61-469-8181',
    billing_profile: 'STANDARD',
    is_active: true,
    type: 'raw_material_supplier'
  },
  // Packaging Suppliers (5)
  {
    name: 'Smurfit Kappa Group - Europe',
    legal_name: 'Smurfit Kappa Group plc',
    entity_type: 'COMPANY',
    role_taxonomy: 'supplier',
    country: 'IE',
    city: 'Dublin',
    website: 'https://www.smurfitkappa.com',
    email: 'logistics@smurfitkappa.com',
    phone: '+353-1-438-5000',
    billing_profile: 'STANDARD',
    is_active: true,
    type: 'packaging_supplier'
  },
  {
    name: 'Huhtamaki Oyj',
    legal_name: 'Huhtamaki Oyj',
    entity_type: 'COMPANY',
    role_taxonomy: 'supplier',
    country: 'FI',
    city: 'Espoo',
    website: 'https://www.huhtamaki.com',
    email: 'supply@huhtamaki.com',
    phone: '+358-10-686-0000',
    billing_profile: 'STANDARD',
    is_active: true,
    type: 'packaging_supplier'
  },
  {
    name: 'Sealed Air Corporation',
    legal_name: 'Sealed Air Corporation',
    entity_type: 'COMPANY',
    role_taxonomy: 'supplier',
    country: 'US',
    city: 'Charlotte, NC',
    state_province: 'North Carolina',
    website: 'https://www.sealedair.com',
    email: 'logistics@sealedair.com',
    phone: '+1-980-325-6000',
    billing_profile: 'STANDARD',
    is_active: true,
    type: 'packaging_supplier'
  },
  {
    name: 'Berry Global Group Inc',
    legal_name: 'Berry Global Group Inc',
    entity_type: 'COMPANY',
    role_taxonomy: 'supplier',
    country: 'US',
    city: 'Evansville, IN',
    state_province: 'Indiana',
    website: 'https://www.berryglobal.com',
    email: 'procurement@berryglobal.com',
    phone: '+1-812-424-2904',
    billing_profile: 'STANDARD',
    is_active: true,
    type: 'packaging_supplier'
  },
  {
    name: 'WestRock Company',
    legal_name: 'WestRock Company',
    entity_type: 'COMPANY',
    role_taxonomy: 'supplier',
    country: 'US',
    city: 'Atlanta, GA',
    state_province: 'Georgia',
    website: 'https://www.westrock.com',
    email: 'sales@westrock.com',
    phone: '+1-404-346-6800',
    billing_profile: 'STANDARD',
    is_active: true,
    type: 'packaging_supplier'
  },
  // Logistics Service Providers (5)
  {
    name: 'DACHSER SE',
    legal_name: 'DACHSER SE',
    entity_type: 'COMPANY',
    role_taxonomy: 'supplier',
    country: 'DE',
    city: 'Augsburg',
    website: 'https://www.dachser.com',
    email: 'forwarding@dachser.de',
    phone: '+49-821-7873-0',
    billing_profile: 'STANDARD',
    is_active: true,
    type: 'logistics_provider'
  },
  {
    name: 'Hellmann Worldwide Logistics',
    legal_name: 'Hellmann Worldwide Logistics GmbH',
    entity_type: 'COMPANY',
    role_taxonomy: 'supplier',
    country: 'DE',
    city: 'Osnabrück',
    website: 'https://www.hellmann.com',
    email: 'logistics@hellmann.com',
    phone: '+49-541-323-1',
    billing_profile: 'STANDARD',
    is_active: true,
    type: 'logistics_provider'
  },
  {
    name: 'DHL Supply Chain Solutions',
    legal_name: 'Deutsche Post DHL Group',
    entity_type: 'COMPANY',
    role_taxonomy: 'supplier',
    country: 'DE',
    city: 'Bonn',
    website: 'https://www.dhl.com/supplychain',
    email: 'forwarding@dhl.de',
    phone: '+49-228-182-0',
    billing_profile: 'STANDARD',
    is_active: true,
    type: 'logistics_provider'
  },
  {
    name: 'Geodis Logistics',
    legal_name: 'Geodis SA',
    entity_type: 'COMPANY',
    role_taxonomy: 'supplier',
    country: 'FR',
    city: 'Chenove',
    website: 'https://www.geodis.com',
    email: 'info@geodis.com',
    phone: '+33-3-80-64-73-00',
    billing_profile: 'STANDARD',
    is_active: true,
    type: 'logistics_provider'
  },
  {
    name: 'CEVA Logistics Ltd',
    legal_name: 'CEVA Logistics Limited',
    entity_type: 'COMPANY',
    role_taxonomy: 'supplier',
    country: 'GB',
    city: 'London',
    website: 'https://www.cevalogistics.com',
    email: 'contact@cevalogistics.com',
    phone: '+44-20-7802-8700',
    billing_profile: 'STANDARD',
    is_active: true,
    type: 'logistics_provider'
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

async function createSuppliers(token) {
  const results = {
    raw_material_supplier: 0,
    packaging_supplier: 0,
    logistics_provider: 0,
    errors: []
  };

  const authHeaders = {
    'Authorization': `Bearer ${token}`
  };

  console.log('Creating 20 SUPPLIER parties...\n');

  for (const supplier of suppliers) {
    const type = supplier.type;
    const { type: _, ...partyData } = supplier; // Extract type, exclude from API payload

    try {
      const response = await post('/parties/', partyData, authHeaders);
      const createdParty = JSON.parse(response.data);
      results[type]++;
      console.log(`✓ [${type}] Created: ${createdParty.id} - ${supplier.name} (${supplier.country})`);
    } catch (error) {
      console.error(`✗ [${type}] Failed to create ${supplier.name}:`, error.status, error.error?.detail || '');
      results.errors.push({ name: supplier.name, status: error.status, error: error.error });
    }
  }

  return results;
}

(async () => {
  try {
    console.log('Authenticating...\n');
    const token = await getAuthToken();
    console.log('Authentication successful!\n');

    const results = await createSuppliers(token);

    console.log('\n=== SUMMARY ===');
    console.log(`Raw Material Suppliers created: ${results.raw_material_supplier}`);
    console.log(`Packaging Suppliers created: ${results.packaging_supplier}`);
    console.log(`Logistics Providers created: ${results.logistics_provider}`);
    console.log(`Total created: ${results.raw_material_supplier + results.packaging_supplier + results.logistics_provider}`);

    if (results.errors.length > 0) {
      console.log(`\nErrors: ${results.errors.length}`);
      results.errors.forEach(err => {
        console.log(`  - ${err.name}: ${err.status}`);
      });
    }
  } catch (error) {
    console.error('Fatal error:', error);
    process.exit(1);
  }
})();
