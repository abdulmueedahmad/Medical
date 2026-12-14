// Public estimated surgery prices, retained from the existing clinic services catalog.
export const surgeries = Object.freeze([
  {
    "id": "submandibular-gland-excision",
    "name": "Submandibular Gland Excision",
    "priceRange": "Rs. 1,20,000 to 2,50,000",
    "description": "Surgical removal of submandibular salivary gland for various conditions",
    "minPrice": 120000,
    "maxPrice": 250000
  },
  {
    "id": "bronchoscopy",
    "name": "Bronchoscopy",
    "priceRange": "Rs. 60,000 to 1,20,000",
    "description": "Diagnostic and therapeutic procedure to examine the airways",
    "minPrice": 60000,
    "maxPrice": 120000
  },
  {
    "id": "tympanoplasty-thyroglossal-cyst-sinus",
    "name": "Tympanoplasty Thyroglossal Cyst / Sinus Surgery",
    "priceRange": "Rs. 1,00,000 to 2,00,000",
    "description": "Combined procedure for ear drum repair and thyroglossal cyst removal",
    "minPrice": 100000,
    "maxPrice": 200000
  },
  {
    "id": "rhinoplasty",
    "name": "Rhinoplasty",
    "priceRange": "Rs. 1,20,000 to 2,40,000",
    "description": "Cosmetic and functional nose surgery for breathing and appearance",
    "minPrice": 120000,
    "maxPrice": 240000
  },
  {
    "id": "tympanoplasty",
    "name": "Tympanoplasty",
    "priceRange": "Rs. 1,30,000 to 2,50,000",
    "description": "Surgical repair of eardrum and small bones of the middle ear",
    "minPrice": 130000,
    "maxPrice": 250000
  },
  {
    "id": "mastoid-exploration",
    "name": "Mastoid Exploration",
    "priceRange": "Rs. 1,50,000 to 3,00,000",
    "description": "Surgical exploration of the mastoid area behind the ear, when clinically indicated.",
    "minPrice": 150000,
    "maxPrice": 300000
  },
  {
    "id": "tonsillectomy",
    "name": "Tonsillectomy",
    "priceRange": "Rs. 1,00,000 to 2,00,000",
    "description": "Complete surgical removal of tonsils for chronic conditions",
    "minPrice": 100000,
    "maxPrice": 200000
  },
  {
    "id": "septoplasty",
    "name": "Septoplasty",
    "priceRange": "Rs. 1,00,000 to 2,00,000",
    "description": "Surgical correction of deviated nasal septum for improved breathing",
    "minPrice": 100000,
    "maxPrice": 200000
  },
  {
    "id": "esophagoscopy",
    "name": "Esophagoscopy",
    "priceRange": "Rs. 50,000 to 1,00,000",
    "description": "Endoscopic examination of the esophagus for diagnostic purposes",
    "minPrice": 50000,
    "maxPrice": 100000
  }
].map(surgery => Object.freeze(surgery)));
export function findSurgery(value){return typeof value==='string'?surgeries.find(s=>s.id===value||s.name.toLowerCase()===value.trim().toLowerCase()):undefined}
