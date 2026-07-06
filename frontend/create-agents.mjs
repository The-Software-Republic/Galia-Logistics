#!/usr/bin/env node

import http from 'http';
import { URL } from 'url';

const API_URL = 'http://localhost:8085/api';

// 8 AGENT parties: freight forwarders, customs brokers
const agents = [
  // Customs Brokers (3)
  {
    name: 'Grupo Bertolini',
    legal_name: 'Grupo Bertolini SRL',
    entity_type: 'COMPANY',
    role_taxonomy: 'agent',
    country: 'AR',
    city: 'Buenos Aires',
    website: 'https://www.grupobertolini.com.ar',
    email: 'customs@grupobertolini.com.ar',
    phone: '+54-11-4343-7700',
    billing_profile: 'STANDARD',
    is_active: true,
    agency_type: 'customs'
  },
  {
    name: 'Tradintec',
    legal_name: 'Tradintec S.A.',
    entity_type: 'COMPANY',
    role_taxonomy: 'agent',
    country: 'AR',
    city: 'Rosario',
    website: 'https://www.tradintec.com.ar',
    email: 'clearance@tradintec.com.ar',
    phone: '+54-341-5555-2200',
    billing_profile: 'STANDARD',
    is_active: true,
    agency_type: 'customs'
  },
  {
    name: 'Despachantes Asociados',
    legal_name: 'Despachantes Asociados de Aduanal SRL',
    entity_type: 'COMPANY',
    role_taxonomy: 'agent',
    country: 'AR',
    city: 'La Plata',
    website: 'https://www.despachantesasociados.com.ar',
    email: 'aduanal@despachantesasociados.com.ar',
    phone: '+54-221-4242-9800',
    billing_profile: 'STANDARD',
    is_active: true,
    agency_type: 'customs'
  },
  // Freight Forwarders (3)
  {
    name: 'Logistica Fluvial Argentina',
    legal_name: 'Logistica Fluvial Argentina SA',
    entity_type: 'COMPANY',
    role_taxonomy: 'agent',
    country: 'AR',
    city: 'Buenos Aires',
    website: 'https://www.logfluvial.com.ar',
    email: 'forwarding@logfluvial.com.ar',
    phone: '+54-11-5555-8800',
    billing_profile: 'STANDARD',
    is_active: true,
    agency_type: 'ff'
  },
  {
    name: 'Transportes Internacionales del Mercosur',
    legal_name: 'Transportes Internacionales del Mercosur LTDA',
    entity_type: 'COMPANY',
    role_taxonomy: 'agent',
    country: 'BR',
    city: 'Santos',
    website: 'https://www.timerco.br',
    email: 'logistics@timerco.br',
    phone: '+55-13-3223-4400',
    billing_profile: 'STANDARD',
    is_active: true,
    agency_type: 'ff'
  },
  {
    name: 'Integrada Logistica Global',
    legal_name: 'Integrada Logistica Global Limitada',
    entity_type: 'COMPANY',
    role_taxonomy: 'agent',
    country: 'CL',
    city: 'Valparaíso',
    website: 'https://www.integrada-log.cl',
    email: 'forwarding@integrada-log.cl',
    phone: '+56-32-2666-3300',
    billing_profile: 'STANDARD',
    is_active: true,
    agency_type: 'ff'
  },
  // Both FF and Customs Broker (2)
  {
    name: 'Global Trade Solutions Sudamérica',
    legal_name: 'Global Trade Solutions Sudamérica SpA',
    entity_type: 'COMPANY',
    role_taxonomy: 'agent',
    country: 'PE',
    city: 'Lima',
    website: 'https://www.gtsudamerica.pe',
    email: 'operations@gtsudamerica.pe',
    phone: '+51-1-7777-9200',
    billing_profile: 'STANDARD',
    is_active: true,
    agency_type: 'both'
  },
  {
    name: 'Puerto y Aduanas Asociadas',
    legal_name: 'Puerto y Aduanas Asociadas S.A.',
    entity_type: 'COMPANY',
    role_taxonomy: 'agent',
    country: 'UY',
    city: 'Montevideo',
    website: 'https://www.pya-asociadas.com.uy',
    email: 'customs-freight@pya-asociadas.com.uy',
    phone: '+598-2-9999-6100',
    billing_profile: 'STANDARD',
    is_active: true,
    agency_type: 'both'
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

async function createAgents(token) {
  const results = {
    customs: 0,
    ff: 0,
    both: 0,
    errors: [],
    created: []
  };

  const authHeaders = {
    'Authorization': `Bearer ${token}`
  };

  console.log('Creating 8 AGENT parties...\n');

  for (const agent of agents) {
    const agencyType = agent.agency_type;
    const { agency_type: _, ...partyData } = agent; // Extract agency_type, exclude from API payload

    try {
      const response = await post('/parties/', partyData, authHeaders);
      const createdParty = JSON.parse(response.data);
      results[agencyType]++;
      results.created.push({
        party_id: createdParty.id,
        name: agent.name,
        type: agencyType
      });
      console.log(`✓ [${agencyType}] Created: ${createdParty.id} - ${agent.name} (${agent.country})`);
    } catch (error) {
      console.error(`✗ [${agencyType}] Failed to create ${agent.name}:`, error.status, error.error?.detail || '');
      results.errors.push({ name: agent.name, status: error.status, error: error.error });
    }
  }

  return results;
}

(async () => {
  try {
    console.log('Authenticating...\n');
    const token = await getAuthToken();
    console.log('Authentication successful!\n');

    const results = await createAgents(token);

    console.log('\n=== CREATED AGENTS ===');
    results.created.forEach(agent => {
      console.log(`${agent.party_id}\t${agent.name}\t${agent.type}`);
    });

    console.log('\n=== SUMMARY ===');
    console.log(`Customs Brokers created: ${results.customs}`);
    console.log(`Freight Forwarders created: ${results.ff}`);
    console.log(`Both FF & Customs created: ${results.both}`);
    console.log(`Total created: ${results.customs + results.ff + results.both}`);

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
