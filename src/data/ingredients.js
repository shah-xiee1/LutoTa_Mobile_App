export const PANTRY_INGREDIENTS = [
  { id: 'rice', name: 'Rice (Bigas)', emoji: '🍚', estPrice: 12, category: 'Staples' },
  { id: 'egg', name: 'Eggs (Itlog)', emoji: '🥚', estPrice: 9, category: 'Proteins' },
  { id: 'garlic', name: 'Garlic (Bawang)', emoji: '🧄', estPrice: 5, category: 'Aromatics' },
  { id: 'onion', name: 'Red Onion (Sibuyas)', emoji: '🧅', estPrice: 8, category: 'Aromatics' },
  { id: 'tomato', name: 'Tomatoes (Kamatis)', emoji: '🍅', estPrice: 10, category: 'Vegetables' },
  { id: 'ginger', name: 'Ginger (Luya)', emoji: '🫚', estPrice: 5, category: 'Aromatics' },
  { id: 'soy_sauce', name: 'Soy Sauce (Toyo)', emoji: '🍶', estPrice: 5, category: 'Sauces' },
  { id: 'vinegar', name: 'Cane Vinegar (Suka)', emoji: '🍶', estPrice: 5, category: 'Sauces' },
  { id: 'patis', name: 'Fish Sauce (Patis)', emoji: '🐟', estPrice: 5, category: 'Sauces' },
  { id: 'cooking_oil', name: 'Cooking Oil', emoji: '🫗', estPrice: 6, category: 'Staples' },
  { id: 'salt', name: 'Salt & Pepper', emoji: '🧂', estPrice: 3, category: 'Staples' },
  { id: 'chicken', name: 'Chicken Cut-Ups', emoji: '🍗', estPrice: 55, category: 'Proteins' },
  { id: 'pork', name: 'Pork / Ground Pork', emoji: '🥩', estPrice: 65, category: 'Proteins' },
  { id: 'fish', name: 'Bangus / Galunggong', emoji: '🐟', estPrice: 55, category: 'Proteins' },
  { id: 'tofu', name: 'Firm Tofu (Tokwa)', emoji: '🧊', estPrice: 20, category: 'Proteins' },
  { id: 'canned_tuna', name: 'Canned Tuna', emoji: '🥫', estPrice: 32, category: 'Pantry' },
  { id: 'monggo', name: 'Munggo Beans', emoji: '🌱', estPrice: 18, category: 'Pantry' },
  { id: 'cabbage', name: 'Cabbage (Repolyo)', emoji: '🥬', estPrice: 20, category: 'Vegetables' },
  { id: 'eggplant', name: 'Eggplant (Talong)', emoji: '🍆', estPrice: 18, category: 'Vegetables' },
  { id: 'ampalaya', name: 'Ampalaya', emoji: '🥒', estPrice: 20, category: 'Vegetables' },
  { id: 'kangkong', name: 'Kangkong / Malunggay', emoji: '🌿', estPrice: 15, category: 'Vegetables' },
  { id: 'sayote', name: 'Sayote', emoji: '🍐', estPrice: 15, category: 'Vegetables' },
  { id: 'calamansi', name: 'Calamansi', emoji: '🍋', estPrice: 10, category: 'Produce' },
  { id: 'saba', name: 'Saba Bananas', emoji: '🍌', estPrice: 25, category: 'Produce' },
  { id: 'macaroni', name: 'Elbow Macaroni', emoji: '🍲', estPrice: 20, category: 'Staples' },
];

export const COOKBOOK_CATEGORIES = [
  { id: 'All', label: 'All Recipes', icon: 'book-open-variant', color: '#D96B27' },
  { id: 'Budget Ulam', label: 'Budget Ulam', icon: 'pot-steam-outline', color: '#D96B27' },
  { id: 'Breakfast', label: 'Almusal & Silog', icon: 'coffee-outline', color: '#E07A35' },
  { id: 'Soups', label: 'Sabaw & Soups', icon: 'bowl-mix-outline', color: '#556B2F' },
  { id: 'Snacks', label: 'Merienda', icon: 'cookie-outline', color: '#C87D20' },
  { id: 'Desserts', label: 'Kakanin & Desserts', icon: 'cupcake', color: '#B85D43' },
  { id: 'Beverages', label: 'Palamig & Drinks', icon: 'cup-outline', color: '#4A7C59' },
  { id: 'Healthy Meals', label: 'Gulay & Healthy', icon: 'leaf', color: '#4A7C59' },
  { id: 'Appetizers', label: 'Pulutan & Sides', icon: 'food-drumstick-outline', color: '#9C522B' },
];

export const DIFFICULTY_LEVELS = ['All', 'Easy', 'Medium', 'Hard'];

export const CUISINES = [
  'All',
  'Filipino',
  'Tagalog',
  'Visayan',
  'Kapampangan',
  'Ilocano',
];

export const WEEK_DAYS = [
  { key: 'mon', label: 'Mon', full: 'Monday' },
  { key: 'tue', label: 'Tue', full: 'Tuesday' },
  { key: 'wed', label: 'Wed', full: 'Wednesday' },
  { key: 'thu', label: 'Thu', full: 'Thursday' },
  { key: 'fri', label: 'Fri', full: 'Friday' },
  { key: 'sat', label: 'Sat', full: 'Saturday' },
  { key: 'sun', label: 'Sun', full: 'Sunday' },
];

export const MEAL_SLOTS = [
  { key: 'Breakfast', label: 'Almusal', icon: 'sunny-outline' },
  { key: 'Lunch', label: 'Tanghalian', icon: 'restaurant-outline' },
  { key: 'Dinner', label: 'Hapunan', icon: 'moon-outline' },
  { key: 'Snack', label: 'Merienda', icon: 'cafe-outline' },
];
