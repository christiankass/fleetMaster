// URL de l'API Backend
export const API_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

// Constantes pour l'automobile
export const MARQUES_AUTOMOBILES = [
  "Acura", "Alfa Romeo", "Aston Martin", "Audi", "Bentley", "BMW", "Bugatti", "Buick", 
  "Cadillac", "Chevrolet", "Chrysler", "Citroën", "Dacia", "Daewoo", "Daihatsu", 
  "Dodge", "Ferrari", "Fiat", "Ford", "Genesis", "GMC", "Honda", "Hyundai", "Infiniti",
  "Isuzu", "Jaguar", "Jeep", "Kia", "Lamborghini", "Land Rover", "Lexus", "Lincoln",
  "Lotus", "Maserati", "Mazda", "McLaren", "Mercedes-Benz", "Mini", "Mitsubishi", 
  "Nissan", "Opel", "Peugeot", "Porsche", "Ram", "Renault", "Rolls-Royce", "Saab",
  "Seat", "Skoda", "Subaru", "Suzuki", "Tesla", "Toyota", "Volkswagen", "Volvo"
];

export const MODELES_POPULAIRES = [
  "Accord", "Altima", "Camry", "Civic", "Corolla", "Cruze", "Elantra", "Equinox", 
  "Escape", "Explorer", "F-150", "Fusion", "Impreza", "Malibu", "Maxima", "Optima",
  "Outback", "Passat", "Pilot", "Prius", "Rav4", "Sentra", "Silverado", "Sonata",
  "Tucson", "CX-5", "CR-V", "Highlander", "Jetta", "Legacy", "Murano",
  "Pathfinder", "Rogue", "Santa Fe", "Sienna", "Tacoma", "Tundra", "Versa", "X-Trail"
];

export const FORMULES_SERVICE = ["Basic", "Standard", "Premium"];

// Plans d'abonnement par défaut
export const DEFAULT_SUBSCRIPTION_PLANS = [
  { 
    id: 'basic', 
    name: 'Basique', 
    price: 220, 
    features: ['Jusqu\'à 5 véhicules', 'Support basique', 'Rapports mensuels'],
    vehicleLimit: 5,
    color: 'blue'
  },
  { 
    id: 'standard', 
    name: 'Standard', 
    price: 250, 
    features: ['Jusqu\'à 15 véhicules', 'Support prioritaire', 'Rapports hebdomadaires', 'Exports PDF'],
    vehicleLimit: 15,
    color: 'green'
  },
  { 
    id: 'premium', 
    name: 'Premium', 
    price: 350, 
    features: ['Véhicules illimités', 'Support 24/7', 'Rapports temps réel', 'Tous les exports', 'Personnalisation avancée'],
    vehicleLimit: null,
    color: 'purple'
  }
];
