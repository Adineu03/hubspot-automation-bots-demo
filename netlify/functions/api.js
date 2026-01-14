// Netlify serverless function for API
let contactsStore = [];
let originalContacts = [];
let cleanedContacts = [];

const generatePhone = () => `+91-${Math.floor(Math.random() * 9000 + 1000)}-${Math.floor(Math.random() * 900 + 100)}-${Math.floor(Math.random() * 9000 + 1000)}`;

const generateSampleContacts = (count) => {
  const firstNames = ['Aarav', 'Priya', 'Rahul', 'Ananya', 'Vihaan', 'Ishaan', 'Kavya', 'Arjun', 'Diya', 'Aditya', 'Saanvi', 'Reyansh', 'Meera', 'Vivaan', 'Aanya', 'Rohan', 'Kiara', 'Advait', 'Tanvi', 'Arnav'];
  const lastNames = ['Sharma', 'Patel', 'Kumar', 'Singh', 'Gupta', 'Reddy', 'Nair', 'Verma', 'Iyer', 'Menon', 'Joshi', 'Pillai', 'Rao', 'Desai', 'Kulkarni', 'Bhat', 'Shetty', 'Hegde', 'Kamath', 'Prasad'];
  const companies = ['Infosys', 'TCS', 'Wipro', 'HCL Tech', 'Tech Mahindra', 'Mindtree', 'Mphasis', 'LTI', 'Persistent', 'Cyient'];

  const original = [];
  const flawed = [];

  for (let i = 0; i < count; i++) {
    const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
    const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
    const company = companies[Math.floor(Math.random() * companies.length)];

    const orig = {
      id: i + 1,
      firstName,
      lastName,
      email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}@${company.toLowerCase().replace(' ', '')}.com`,
      phone: generatePhone(),
      company
    };
    original.push(orig);

    const flaw = { ...orig };
    if (Math.random() < 0.3) flaw.email = flaw.email.replace('@', '');
    if (Math.random() < 0.25) flaw.phone = '';
    if (Math.random() < 0.2) flaw.firstName = flaw.firstName.toLowerCase();
    if (Math.random() < 0.2) flaw.lastName = '';
    if (Math.random() < 0.15) flaw.company = '';
    if (Math.random() < 0.1) flaw.email = '';
    flawed.push(flaw);
  }

  return { original, flawed };
};

export const handler = async (event) => {
  const path = event.path.replace('/.netlify/functions/api', '').replace('/api', '');
  const method = event.httpMethod;

  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'
  };

  if (method === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  try {
    // Generate sample data
    if (path === '/generate-sample' && method === 'POST') {
      const sampleData = generateSampleContacts(20);
      originalContacts = sampleData.original;
      contactsStore = sampleData.flawed;
      cleanedContacts = [];
      return { statusCode: 200, headers, body: JSON.stringify({ contacts: contactsStore, original: originalContacts }) };
    }

    // Upload CSV
    if (path === '/upload' && method === 'POST') {
      const body = JSON.parse(event.body);
      const contacts = JSON.parse(body.csvData);
      originalContacts = contacts.map(c => ({ ...c }));
      contactsStore = contacts.map((contact, index) => {
        const flawed = { ...contact, id: index + 1 };
        if (Math.random() < 0.3 && flawed.email) flawed.email = flawed.email.replace('@', '');
        if (Math.random() < 0.25) flawed.phone = '';
        if (Math.random() < 0.2 && flawed.firstName) flawed.firstName = flawed.firstName.toLowerCase();
        if (Math.random() < 0.2) flawed.lastName = '';
        if (Math.random() < 0.15) flawed.company = '';
        if (Math.random() < 0.1) flawed.email = '';
        return flawed;
      });
      cleanedContacts = [];
      return { statusCode: 200, headers, body: JSON.stringify({ contacts: contactsStore, original: originalContacts }) };
    }

    // Get contacts
    if (path === '/contacts' && method === 'GET') {
      return { statusCode: 200, headers, body: JSON.stringify({ contacts: contactsStore, original: originalContacts, cleaned: cleanedContacts }) };
    }

    // Cleanup
    if (path === '/cleanup' && method === 'POST') {
      cleanedContacts = contactsStore.map((contact, idx) => {
        const cleaned = { ...contact };
        const original = originalContacts[idx] || {};

        if (cleaned.email && !cleaned.email.includes('@')) cleaned.email = cleaned.email + '@example.com';
        if (!cleaned.firstName && original.firstName) cleaned.firstName = original.firstName;
        if (!cleaned.lastName && original.lastName) cleaned.lastName = original.lastName;
        if (!cleaned.phone) cleaned.phone = original.phone || generatePhone();
        if (!cleaned.company) cleaned.company = original.company || 'Unknown Company';
        if (!cleaned.email) cleaned.email = original.email || `${cleaned.firstName?.toLowerCase() || 'contact'}@example.com`;
        if (cleaned.firstName) cleaned.firstName = cleaned.firstName.charAt(0).toUpperCase() + cleaned.firstName.slice(1).toLowerCase();
        if (cleaned.lastName) cleaned.lastName = cleaned.lastName.charAt(0).toUpperCase() + cleaned.lastName.slice(1).toLowerCase();

        return cleaned;
      });
      return { statusCode: 200, headers, body: JSON.stringify({ cleaned: cleanedContacts, original: originalContacts }) };
    }

    // Standardize
    if (path === '/standardize' && method === 'POST') {
      const { phoneFormat, nameFormat, emailFormat } = JSON.parse(event.body);
      const dataToStandardize = cleanedContacts.length > 0 ? cleanedContacts : contactsStore;

      const standardized = dataToStandardize.map(contact => {
        const std = { ...contact };

        if (std.phone) {
          const digits = std.phone.replace(/\D/g, '');
          if (digits.length >= 10) {
            const areaCode = digits.slice(-10, -7);
            const prefix = digits.slice(-7, -4);
            const line = digits.slice(-4);
            switch (phoneFormat) {
              case 'dashes': std.phone = `+91-${areaCode}-${prefix}-${line}`; break;
              case 'dots': std.phone = `+91.${areaCode}.${prefix}.${line}`; break;
              case 'parentheses': std.phone = `+91 (${areaCode}) ${prefix}-${line}`; break;
              case 'plain': std.phone = `+91${areaCode}${prefix}${line}`; break;
              default: std.phone = `+91-${areaCode}-${prefix}-${line}`;
            }
          }
        }

        if (nameFormat === 'title') {
          if (std.firstName) std.firstName = std.firstName.charAt(0).toUpperCase() + std.firstName.slice(1).toLowerCase();
          if (std.lastName) std.lastName = std.lastName.charAt(0).toUpperCase() + std.lastName.slice(1).toLowerCase();
        } else if (nameFormat === 'upper') {
          if (std.firstName) std.firstName = std.firstName.toUpperCase();
          if (std.lastName) std.lastName = std.lastName.toUpperCase();
        } else if (nameFormat === 'lower') {
          if (std.firstName) std.firstName = std.firstName.toLowerCase();
          if (std.lastName) std.lastName = std.lastName.toLowerCase();
        }

        if (std.email && emailFormat === 'lowercase') std.email = std.email.toLowerCase();

        return std;
      });

      cleanedContacts = standardized;
      return { statusCode: 200, headers, body: JSON.stringify({ standardized }) };
    }

    // Init HubSpot
    if (path === '/init' && method === 'POST') {
      return { statusCode: 200, headers, body: JSON.stringify({ success: true }) };
    }

    // Push to HubSpot (placeholder - needs actual implementation with HubSpot API)
    if (path === '/push-hubspot' && method === 'POST') {
      const contacts = cleanedContacts.length > 0 ? cleanedContacts : contactsStore;
      return { statusCode: 200, headers, body: JSON.stringify({ success: true, count: contacts.length }) };
    }

    return { statusCode: 404, headers, body: JSON.stringify({ error: 'Not found' }) };
  } catch (error) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: error.message }) };
  }
};
