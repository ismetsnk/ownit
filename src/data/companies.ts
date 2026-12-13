// Curated companies people pay or use every day.
// `match` is tested (case-insensitive) against CoinGecko coin names of
// tokenized stocks / pre-IPO tokens that live on Solana.
// `aliases` are brand words we look for in pasted text (receipts, bank
// statements, App Store emails). `monthly` is a typical, editable estimate.

export type CompanyCategory =
  | "AI"
  | "Streaming & media"
  | "Phones & computers"
  | "Shopping"
  | "Food & drink"
  | "Money & markets"
  | "Space, cars & travel"
  | "Health"
  | "Games";

export type Company = {
  key: string;
  name: string;
  category: CompanyCategory;
  match: string;
  aliases: string[];
  uses: string;
  monthly: number;
  privateCo?: boolean;
};

export const COMPANIES: Company[] = [
  // AI
  { key: "openai", name: "OpenAI", category: "AI", match: "openai", aliases: ["openai", "chatgpt", "chat gpt", "sora", "dall-e", "dall·e"], uses: "ChatGPT", monthly: 20, privateCo: true },
  { key: "anthropic", name: "Anthropic", category: "AI", match: "anthropic", aliases: ["anthropic", "claude.ai", "claude pro", "claude max", "claude"], uses: "Claude", monthly: 20, privateCo: true },
  { key: "nvidia", name: "NVIDIA", category: "AI", match: "^nvidia", aliases: ["nvidia", "geforce", "rtx"], uses: "GeForce GPUs, every AI model", monthly: 0 },
  { key: "figure", name: "Figure AI", category: "AI", match: "figure ai", aliases: ["figure ai"], uses: "Humanoid robots", monthly: 0, privateCo: true },
  { key: "neuralink", name: "Neuralink", category: "AI", match: "neuralink", aliases: ["neuralink"], uses: "Brain-computer interfaces", monthly: 0, privateCo: true },

  // Streaming & media
  { key: "netflix", name: "Netflix", category: "Streaming & media", match: "^netflix", aliases: ["netflix"], uses: "Netflix", monthly: 18 },
  { key: "alphabet", name: "Alphabet", category: "Streaming & media", match: "^alphabet", aliases: ["google", "youtube", "gmail", "google one", "google play", "android", "pixel", "waymo", "chrome", "gemini"], uses: "YouTube, Google, Android", monthly: 14 },
  { key: "meta", name: "Meta", category: "Streaming & media", match: "^meta\\b", aliases: ["meta platforms", "facebook", "instagram", "whatsapp", "threads", "oculus", "meta quest"], uses: "Instagram, WhatsApp, Facebook", monthly: 0 },
  { key: "disney", name: "Disney", category: "Streaming & media", match: "^disney", aliases: ["disney", "disney+", "hulu", "espn", "marvel", "pixar"], uses: "Disney+, Hulu, ESPN", monthly: 12 },
  { key: "spotify", name: "Spotify", category: "Streaming & media", match: "^spotify", aliases: ["spotify"], uses: "Spotify Premium", monthly: 12 },
  { key: "reddit", name: "Reddit", category: "Streaming & media", match: "^reddit", aliases: ["reddit"], uses: "Reddit", monthly: 0 },
  { key: "snap", name: "Snap", category: "Streaming & media", match: "^snap\\b", aliases: ["snapchat", "snapchat+"], uses: "Snapchat", monthly: 0 },
  { key: "amc", name: "AMC Theatres", category: "Streaming & media", match: "^amc entertainment", aliases: ["amc theatres", "amc theaters", "amc stubs"], uses: "Movie nights", monthly: 0 },
  { key: "adobe", name: "Adobe", category: "Streaming & media", match: "^adobe", aliases: ["adobe", "photoshop", "lightroom", "creative cloud", "acrobat"], uses: "Photoshop, Acrobat", monthly: 0 },

  // Phones & computers
  { key: "apple", name: "Apple", category: "Phones & computers", match: "^apple\\b", aliases: ["apple.com", "apple music", "icloud", "iphone", "ipad", "macbook", "airpods", "app store", "itunes", "apple tv", "apple one"], uses: "iPhone, iCloud, Apple Music", monthly: 15 },
  { key: "microsoft", name: "Microsoft", category: "Phones & computers", match: "^microsoft", aliases: ["microsoft", "xbox", "game pass", "microsoft 365", "office 365", "windows", "linkedin", "github", "copilot", "minecraft", "skype"], uses: "Windows, Xbox, Microsoft 365", monthly: 10 },
  { key: "amd", name: "AMD", category: "Phones & computers", match: "^amd\\b", aliases: ["amd", "ryzen", "radeon"], uses: "Ryzen & Radeon chips", monthly: 0 },
  { key: "intel", name: "Intel", category: "Phones & computers", match: "^intel\\b", aliases: ["intel"], uses: "Intel Inside", monthly: 0 },
  { key: "qualcomm", name: "Qualcomm", category: "Phones & computers", match: "^qualcomm", aliases: ["qualcomm", "snapdragon"], uses: "Snapdragon in your phone", monthly: 0 },
  { key: "arm", name: "Arm", category: "Phones & computers", match: "^arm holdings", aliases: ["arm holdings"], uses: "The chip design in nearly every phone", monthly: 0 },
  { key: "tsmc", name: "TSMC", category: "Phones & computers", match: "taiwan semiconductor|^tsmc", aliases: ["tsmc", "taiwan semiconductor"], uses: "Makes the chips in your phone", monthly: 0 },

  // Shopping
  { key: "amazon", name: "Amazon", category: "Shopping", match: "^amazon\\b", aliases: ["amazon", "amzn", "prime video", "amazon prime", "kindle", "audible", "alexa", "aws", "whole foods", "twitch"], uses: "Amazon Prime", monthly: 15 },
  { key: "costco", name: "Costco", category: "Shopping", match: "^costco", aliases: ["costco"], uses: "Costco membership", monthly: 6 },
  { key: "pdd", name: "PDD (Temu)", category: "Shopping", match: "^pdd holdings", aliases: ["temu", "pinduoduo", "pdd holdings"], uses: "Temu", monthly: 0 },
  { key: "alibaba", name: "Alibaba", category: "Shopping", match: "^alibaba", aliases: ["alibaba", "aliexpress", "taobao"], uses: "AliExpress", monthly: 0 },
  { key: "jd", name: "JD.com", category: "Shopping", match: "^jd\\.com", aliases: ["jd.com"], uses: "JD.com", monthly: 0 },
  { key: "walmart", name: "Walmart", category: "Shopping", match: "^walmart", aliases: ["walmart", "walmart+", "sam's club"], uses: "Walmart", monthly: 0 },
  { key: "nike", name: "Nike", category: "Shopping", match: "^nike\\b", aliases: ["nike", "jordan brand", "converse"], uses: "Your sneakers", monthly: 0 },
  { key: "shopify", name: "Shopify", category: "Shopping", match: "^shopify", aliases: ["shopify", "shop pay"], uses: "Shop Pay checkouts", monthly: 0 },
  { key: "homedepot", name: "Home Depot", category: "Shopping", match: "^home depot", aliases: ["home depot", "the home depot"], uses: "Home Depot", monthly: 0 },
  { key: "coupang", name: "Coupang", category: "Shopping", match: "^coupang", aliases: ["coupang"], uses: "Coupang", monthly: 0 },

  // Food & drink
  { key: "starbucks", name: "Starbucks", category: "Food & drink", match: "^starbucks", aliases: ["starbucks"], uses: "Your coffee", monthly: 40 },
  { key: "mcdonalds", name: "McDonald's", category: "Food & drink", match: "^mcdonald", aliases: ["mcdonald's", "mcdonalds", "mcdonald"], uses: "Big Macs & fries", monthly: 25 },
  { key: "cocacola", name: "Coca-Cola", category: "Food & drink", match: "^coca-cola", aliases: ["coca-cola", "coca cola", "coke", "fanta", "sprite", "costa coffee", "powerade"], uses: "Coke, Fanta, Sprite", monthly: 10 },
  { key: "chipotle", name: "Chipotle", category: "Food & drink", match: "^chipotle", aliases: ["chipotle"], uses: "Burrito bowls", monthly: 0 },
  { key: "pepsico", name: "PepsiCo", category: "Food & drink", match: "^pepsico", aliases: ["pepsi", "pepsico", "lay's", "lays", "doritos", "cheetos", "gatorade", "quaker", "7up", "mountain dew"], uses: "Pepsi, Lay's, Doritos", monthly: 10 },
  { key: "wendys", name: "Wendy's", category: "Food & drink", match: "wendy's", aliases: ["wendy's", "wendys"], uses: "Wendy's", monthly: 0 },
  { key: "krispykreme", name: "Krispy Kreme", category: "Food & drink", match: "^krispy kreme", aliases: ["krispy kreme"], uses: "Doughnuts", monthly: 0 },

  // Money & markets
  { key: "visa", name: "Visa", category: "Money & markets", match: "^visa\\b", aliases: ["visa card", "visa debit", "visa credit", "visa ****", "visa ending"], uses: "Every card swipe", monthly: 0 },
  { key: "mastercard", name: "Mastercard", category: "Money & markets", match: "^mastercard", aliases: ["mastercard", "maestro"], uses: "Every card swipe", monthly: 0 },
  { key: "paypal", name: "PayPal", category: "Money & markets", match: "^paypal", aliases: ["paypal", "venmo"], uses: "PayPal & Venmo", monthly: 0 },
  { key: "coinbase", name: "Coinbase", category: "Money & markets", match: "^coinbase", aliases: ["coinbase"], uses: "Coinbase", monthly: 0 },
  { key: "robinhood", name: "Robinhood", category: "Money & markets", match: "^robinhood", aliases: ["robinhood"], uses: "Robinhood", monthly: 5 },
  { key: "circle", name: "Circle", category: "Money & markets", match: "^circle\\b", aliases: ["circle internet", "usdc"], uses: "USDC, the dollar in your wallet", monthly: 0 },
  { key: "polymarket", name: "Polymarket", category: "Money & markets", match: "polymarket", aliases: ["polymarket"], uses: "Prediction markets", monthly: 0, privateCo: true },
  { key: "kalshi", name: "Kalshi", category: "Money & markets", match: "kalshi", aliases: ["kalshi"], uses: "Prediction markets", monthly: 0, privateCo: true },
  { key: "berkshire", name: "Berkshire Hathaway", category: "Money & markets", match: "^berkshire", aliases: ["berkshire", "geico", "duracell", "dairy queen"], uses: "GEICO, Duracell, Dairy Queen", monthly: 0 },
  { key: "jpmorgan", name: "JPMorgan Chase", category: "Money & markets", match: "^jpmorgan", aliases: ["jpmorgan", "chase bank", "chase sapphire", "chase freedom", "chase.com"], uses: "Chase cards & bank", monthly: 0 },
  { key: "bofa", name: "Bank of America", category: "Money & markets", match: "^bank of america", aliases: ["bank of america", "bofa"], uses: "Bank of America", monthly: 0 },

  // Space, cars & travel
  { key: "spacex", name: "SpaceX", category: "Space, cars & travel", match: "spacex", aliases: ["spacex", "starlink"], uses: "Starlink", monthly: 0, privateCo: true },
  { key: "tesla", name: "Tesla", category: "Space, cars & travel", match: "^tesla\\b", aliases: ["tesla", "supercharger", "cybertruck"], uses: "Tesla & Superchargers", monthly: 0 },
  { key: "toyota", name: "Toyota", category: "Space, cars & travel", match: "^toyota", aliases: ["toyota", "lexus"], uses: "Toyota & Lexus", monthly: 0 },
  { key: "airbnb", name: "Airbnb", category: "Space, cars & travel", match: "^airbnb", aliases: ["airbnb"], uses: "Airbnb stays", monthly: 0 },
  { key: "uber", name: "Uber", category: "Space, cars & travel", match: "^uber\\b", aliases: ["uber", "uber eats", "uber one"], uses: "Rides & Uber Eats", monthly: 30 },
  { key: "rivian", name: "Rivian", category: "Space, cars & travel", match: "^rivian", aliases: ["rivian"], uses: "Rivian", monthly: 0 },
  { key: "ford", name: "Ford", category: "Space, cars & travel", match: "^ford motor", aliases: ["ford motor", "ford f-150", "ford mustang"], uses: "Ford", monthly: 0 },
  { key: "american", name: "American Airlines", category: "Space, cars & travel", match: "^american airlines", aliases: ["american airlines", "aadvantage"], uses: "Flights", monthly: 0 },
  { key: "southwest", name: "Southwest", category: "Space, cars & travel", match: "^southwest airlines", aliases: ["southwest airlines"], uses: "Flights", monthly: 0 },
  { key: "tripcom", name: "Trip.com", category: "Space, cars & travel", match: "^trip\\.com", aliases: ["trip.com", "skyscanner"], uses: "Trip.com, Skyscanner", monthly: 0 },

  // Health
  { key: "novo", name: "Novo Nordisk", category: "Health", match: "^novo nordisk", aliases: ["novo nordisk", "ozempic", "wegovy"], uses: "Ozempic, Wegovy", monthly: 0 },
  { key: "lilly", name: "Eli Lilly", category: "Health", match: "^eli lilly", aliases: ["eli lilly", "lilly", "mounjaro", "zepbound"], uses: "Mounjaro, Zepbound", monthly: 0 },
  { key: "hims", name: "Hims & Hers", category: "Health", match: "^hims", aliases: ["hims & hers", "hims and hers", "forhims", "forhers"], uses: "Hims & Hers", monthly: 0 },
  { key: "oura", name: "Oura", category: "Health", match: "^oura", aliases: ["oura"], uses: "Oura Ring", monthly: 6, privateCo: true },
  { key: "pfizer", name: "Pfizer", category: "Health", match: "^pfizer", aliases: ["pfizer", "advil", "viagra"], uses: "Pfizer medicines", monthly: 0 },
  { key: "moderna", name: "Moderna", category: "Health", match: "^moderna", aliases: ["moderna"], uses: "mRNA vaccines", monthly: 0 },

  // Games
  { key: "taketwo", name: "Take-Two", category: "Games", match: "^take-two", aliases: ["take-two", "rockstar games", "gta", "grand theft auto", "2k games", "nba 2k"], uses: "GTA, NBA 2K", monthly: 0 },
  { key: "gamestop", name: "GameStop", category: "Games", match: "^gamestop", aliases: ["gamestop"], uses: "GameStop", monthly: 0 },
  { key: "roblox", name: "Roblox", category: "Games", match: "^roblox", aliases: ["roblox", "robux"], uses: "Roblox & Robux", monthly: 0 },
];
