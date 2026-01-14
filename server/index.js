import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { Client } from '@hubspot/api-client';

const app = express();
const upload = multer({ storage: multer.memoryStorage() });

app.use(cors());
app.use(express.json());

let hubspotClient = null;
let contactsStore = [];
let originalContacts = [];
let cleanedContacts = [];

// Initialize HubSpot client
app.post('/api/init', (req, res) => {
  const { apiKey } = req.body;
  try {
    hubspotClient = new Client({ accessToken: apiKey });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Upload CSV and create synthetic flawed data
app.post('/api/upload', upload.single('file'), (req, res) => {
  try {
    const csvContent = req.body.csvData;
    const contacts = JSON.parse(csvContent);
    
    // Store original
    originalContacts = contacts.map(c => ({ ...c }));
    
    // Create synthetic flaws
    contactsStore = contacts.map((contact, index) => {
      const flawed = { ...contact, id: index + 1 };
      
      // Randomly introduce flaws
      if (Math.random() < 0.3) flawed.email = flawed.email?.replace('@', '');
      if (Math.random() < 0.25) flawed.phone = '';
      if (Math.random() < 0.2) flawed.firstName = flawed.firstName?.toLowerCase();
      if (Math.random() < 0.2) flawed.lastName = '';
      if (Math.random() < 0.15) flawed.company = '';
      if (Math.random() < 0.1) flawed.email = '';
      
      return flawed;
    });
    
    res.json({ contacts: contactsStore, original: originalContacts });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Generate sample data with flaws
app.post('/api/generate-sample', (req, res) => {
  const sampleData = generateSampleContacts(20);
  originalContacts = sampleData.original;
  contactsStore = sampleData.flawed;
  res.json({ contacts: contactsStore, original: originalContacts });
});

// Get contacts
app.get('/api/contacts', (req, res) => {
  res.json({ contacts: contactsStore, original: originalContacts, cleaned: cleanedContacts });
});

// Clean contacts using AI-like logic
app.post('/api/cleanup', (req, res) => {
  const { contactIds, action } = req.body;
  
  cleanedContacts = contactsStore.map((contact, idx) => {
    if (contactIds && !contactIds.includes(contact.id)) return contact;
    
    const cleaned = { ...contact };
    const original = originalContacts[idx] || {};
    
    // Fix email format
    if (cleaned.email && !cleaned.email.includes('@')) {
      cleaned.email = cleaned.email + '@example.com';
    }
    
    // Restore missing fields from original or generate
    if (!cleaned.firstName && original.firstName) {
      cleaned.firstName = original.firstName;
    }
    if (!cleaned.lastName && original.lastName) {
      cleaned.lastName = original.lastName;
    }
    if (!cleaned.phone) {
      cleaned.phone = original.phone || generatePhone();
    }
    if (!cleaned.company) {
      cleaned.company = original.company || 'Unknown Company';
    }
    if (!cleaned.email) {
      cleaned.email = original.email || `${cleaned.firstName?.toLowerCase() || 'contact'}@example.com`;
    }
    
    // Capitalize names
    if (cleaned.firstName) {
      cleaned.firstName = cleaned.firstName.charAt(0).toUpperCase() + cleaned.firstName.slice(1);
    }
    if (cleaned.lastName) {
      cleaned.lastName = cleaned.lastName.charAt(0).toUpperCase() + cleaned.lastName.slice(1);
    }
    
    return cleaned;
  });
  
  res.json({ cleaned: cleanedContacts, original: originalContacts });
});

// Standardize contacts - enforce consistent formats
app.post('/api/standardize', (req, res) => {
  const { phoneFormat, nameFormat, emailFormat } = req.body;
  
  const standardized = (cleanedContacts.length > 0 ? cleanedContacts : contactsStore).map(contact => {
    const std = { ...contact };
    
    // Standardize phone format
    if (std.phone) {
      const digits = std.phone.replace(/\D/g, '');
      if (digits.length >= 10) {
        const areaCode = digits.slice(-10, -7);
        const prefix = digits.slice(-7, -4);
        const line = digits.slice(-4);
        
        switch (phoneFormat) {
          case 'dashes':
            std.phone = `+1-${areaCode}-${prefix}-${line}`;
            break;
          case 'dots':
            std.phone = `+1.${areaCode}.${prefix}.${line}`;
            break;
          case 'parentheses':
            std.phone = `+1 (${areaCode}) ${prefix}-${line}`;
            break;
          case 'plain':
            std.phone = `+1${areaCode}${prefix}${line}`;
            break;
          default:
            std.phone = `+1-${areaCode}-${prefix}-${line}`;
        }
      }
    }
    
    // Standardize name format
    if (nameFormat === 'title') {
      if (std.firstName) {
        std.firstName = std.firstName.charAt(0).toUpperCase() + std.firstName.slice(1).toLowerCase();
      }
      if (std.lastName) {
        std.lastName = std.lastName.charAt(0).toUpperCase() + std.lastName.slice(1).toLowerCase();
      }
    } else if (nameFormat === 'upper') {
      if (std.firstName) std.firstName = std.firstName.toUpperCase();
      if (std.lastName) std.lastName = std.lastName.toUpperCase();
    } else if (nameFormat === 'lower') {
      if (std.firstName) std.firstName = std.firstName.toLowerCase();
      if (std.lastName) std.lastName = std.lastName.toLowerCase();
    }
    
    // Standardize email format
    if (std.email && emailFormat === 'lowercase') {
      std.email = std.email.toLowerCase();
    }
    
    return std;
  });
  
  cleanedContacts = standardized;
  res.json({ standardized });
});

// Push to HubSpot
app.post('/api/push-hubspot', async (req, res) => {
  if (!hubspotClient) {
    return res.status(400).json({ error: 'HubSpot not initialized' });
  }
  
  try {
    const contacts = cleanedContacts.length > 0 ? cleanedContacts : contactsStore;
    const results = [];
    
    for (const contact of contacts) {
      const properties = {
        email: contact.email,
        firstname: contact.firstName,
        lastname: contact.lastName,
        phone: contact.phone,
        company: contact.company
      };
      
      const response = await hubspotClient.crm.contacts.basicApi.create({ properties });
      results.push(response);
    }
    
    res.json({ success: true, count: results.length });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

function generateSampleContacts(count) {
  const firstNames = ['John', 'Jane', 'Mike', 'Sarah', 'David', 'Emily', 'Chris', 'Lisa', 'Tom', 'Anna'];
  const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Wilson', 'Taylor'];
  const companies = ['Acme Corp', 'TechStart', 'GlobalTech', 'InnovateCo', 'DataDriven', 'CloudFirst', 'NextGen', 'FutureLabs'];
  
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
    
    // Create flawed version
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
}

function generatePhone() {
  return `+1-${Math.floor(Math.random() * 900 + 100)}-${Math.floor(Math.random() * 900 + 100)}-${Math.floor(Math.random() * 9000 + 1000)}`;
}

const PORT = 3001;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
