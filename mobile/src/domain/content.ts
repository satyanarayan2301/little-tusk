// Game content: regions, landmarks, sightings and growth stages.
// Pure data, no React Native imports.
//
// The Long Walk is paced so someone focusing 8 hours a day needs about a
// month (14,400 minutes) to finish it. Early stops come quickly so new users
// get rewards on day one; later gaps grow to a few hours each.

export type RegionId =
  | "kerala" | "thai" | "serengeti"
  | "okavango" | "namib" | "congo" | "sahel" | "srilanka" | "assam" | "nepal" | "borneo" | "homeward";

export interface Region {
  id: RegionId;
  name: string;
  short: string; // postcard stamp text
  sky: string; // scene background colour
  card: string; // postcard colour
}

export const REGION_ORDER: RegionId[] = [
  "kerala", "thai", "serengeti", "okavango", "namib", "congo", "sahel", "srilanka", "assam", "nepal", "borneo", "homeward",
];

export const REGIONS: Record<RegionId, Region> = {
  kerala: { id: "kerala", name: "Kerala Forest", short: "KERALA", sky: "#fde5c2", card: "#bfe0b4" },
  thai: { id: "thai", name: "Thai Riverlands", short: "THAILAND", sky: "#fdd8c4", card: "#f9c9ad" },
  serengeti: { id: "serengeti", name: "Serengeti", short: "SERENGETI", sky: "#fcdba6", card: "#f6d690" },
  okavango: { id: "okavango", name: "Okavango Delta", short: "BOTSWANA", sky: "#f6e7b8", card: "#cfe3a6" },
  namib: { id: "namib", name: "Namib Desert", short: "NAMIBIA", sky: "#fde2c8", card: "#f5b98f" },
  congo: { id: "congo", name: "Congo Rainforest", short: "CONGO", sky: "#e6efd3", card: "#a9d3a0" },
  sahel: { id: "sahel", name: "Sahel Plains", short: "MALI", sky: "#fdeac2", card: "#eed39a" },
  srilanka: { id: "srilanka", name: "Sri Lankan Hills", short: "SRI LANKA", sky: "#fde0d3", card: "#bfe3c4" },
  assam: { id: "assam", name: "Assam Grasslands", short: "ASSAM", sky: "#eef2d9", card: "#d6e3a2" },
  nepal: { id: "nepal", name: "Nepal Terai", short: "NEPAL", sky: "#e1ebf6", card: "#c6d8ee" },
  borneo: { id: "borneo", name: "Borneo Rainforest", short: "BORNEO", sky: "#dcece0", card: "#b4dcc4" },
  homeward: { id: "homeward", name: "Homeward Kerala", short: "HOME", sky: "#fdd6c6", card: "#f6c3cf" },
};

export const NAP_CARD = "#d6d3ea";

export interface Stop {
  id: string;
  name: string;
  region: RegionId;
  /** Total focus minutes needed to reach this stop. */
  at: number;
  emoji: string;
  /** `{name}` is replaced with the calf's name. */
  note: string;
}

export const STOPS: Stop[] = [
  // Kerala Forest (day 1)
  { id: "nursery", name: "Nursery Clearing", region: "kerala", at: 0, emoji: "🌿", note: "Where {name}'s long walk began." },
  { id: "banana", name: "Banana Grove", region: "kerala", at: 25, emoji: "🍌", note: "{name} ate one banana. Then six more." },
  { id: "waterfall", name: "Misty Waterfall", region: "kerala", at: 60, emoji: "💦", note: "{name} stood under the spray and trumpeted." },
  { id: "teak", name: "Old Teak Tree", region: "kerala", at: 110, emoji: "🌳", note: "The best back-scratching tree in India." },
  // Thai Riverlands
  { id: "lotus", name: "Lotus Pond", region: "thai", at: 170, emoji: "🌸", note: "{name} tried to smell every single lotus." },
  { id: "temple", name: "Riverside Temple", region: "thai", at: 240, emoji: "🏯", note: "Quiet bells, warm stones, a long nap." },
  { id: "bridge", name: "Bamboo Bridge", region: "thai", at: 320, emoji: "🎋", note: "It creaked. {name} crossed anyway. Brave!" },
  // Serengeti
  { id: "acacia", name: "Acacia Shade", region: "serengeti", at: 420, emoji: "🦒", note: "A giraffe shared the shade with {name}." },
  { id: "waterhole", name: "Great Waterhole", region: "serengeti", at: 530, emoji: "🦛", note: "Mud bath with the hippos. Best day ever." },
  { id: "kili", name: "Kilimanjaro View", region: "serengeti", at: 660, emoji: "🏔️", note: "{name} saw snow on a mountain for the first time." },
  // Okavango Delta
  { id: "delta", name: "Delta Gateway", region: "okavango", at: 800, emoji: "🐸", note: "{name} heard a whole choir of frogs." },
  { id: "lily", name: "Lily Lagoon", region: "okavango", at: 970, emoji: "🪷", note: "Water lilies everywhere. {name} tiptoed." },
  { id: "mokoro", name: "Mokoro Crossing", region: "okavango", at: 1130, emoji: "🛶", note: "{name} swam across while a canoe drifted by." },
  { id: "eagle", name: "Fish Eagle Tree", region: "okavango", at: 1300, emoji: "🦅", note: "A fish eagle called. {name} trumpeted back." },
  { id: "palmisle", name: "Palm Island", region: "okavango", at: 1470, emoji: "🌴", note: "{name} napped in the shade of a fan palm." },
  { id: "floodplain", name: "Sunset Floodplain", region: "okavango", at: 1630, emoji: "🌅", note: "The whole sky turned pink over the water." },
  // Namib Desert
  { id: "dune", name: "Red Dune", region: "namib", at: 1800, emoji: "🏜️", note: "{name} slid down a dune. Then did it again." },
  { id: "quiver", name: "Quiver Tree Forest", region: "namib", at: 2000, emoji: "🌵", note: "Strange trees with arms like candlesticks." },
  { id: "riverbed", name: "Dry Riverbed", region: "namib", at: 2200, emoji: "🪨", note: "{name} dug for water with a trunk, just like Mum." },
  { id: "fog", name: "Fog Coast", region: "namib", at: 2400, emoji: "🌫️", note: "Cool sea mist on a hot desert morning." },
  { id: "shipwreck", name: "Shipwreck Shore", region: "namib", at: 2600, emoji: "⚓", note: "An old ship, half buried in the sand." },
  { id: "spring", name: "Desert Spring", region: "namib", at: 2800, emoji: "💧", note: "Water in the desert! {name} drank and drank." },
  // Congo Rainforest
  { id: "tunnel", name: "Green Tunnel", region: "congo", at: 3000, emoji: "🍃", note: "The trees closed in like a leafy tunnel." },
  { id: "gorilla", name: "Gorilla Glade", region: "congo", at: 3220, emoji: "🦍", note: "A gorilla watched {name} very seriously." },
  { id: "mushroom", name: "Mushroom Hollow", region: "congo", at: 3430, emoji: "🍄", note: "{name} sniffed every mushroom. Sneezed once." },
  { id: "butterfly", name: "Butterfly Stream", region: "congo", at: 3650, emoji: "🦋", note: "Hundreds of butterflies landed on {name}'s ears." },
  { id: "rainy", name: "Rainy Canopy", region: "congo", at: 3870, emoji: "☔", note: "{name} used an ear as an umbrella." },
  { id: "bai", name: "Forest Clearing", region: "congo", at: 4080, emoji: "🐘", note: "A clearing full of forest elephants. {name} made friends!" },
  // Sahel Plains
  { id: "hand", name: "Hand Rocks", region: "sahel", at: 4300, emoji: "✋", note: "Rocks shaped like a giant hand waving hello." },
  { id: "village", name: "Clay Village", region: "sahel", at: 4530, emoji: "🏺", note: "Kids waved from mud-brick houses." },
  { id: "baobab", name: "Baobab Giant", region: "sahel", at: 4770, emoji: "🌳", note: "{name} hugged a tree a thousand years old." },
  { id: "caravan", name: "Camel Caravan", region: "sahel", at: 5000, emoji: "🐪", note: "{name} walked beside the camels for a while." },
  { id: "lake", name: "Rainy-Season Lake", region: "sahel", at: 5230, emoji: "🏞️", note: "The rains came, and the lake came back." },
  { id: "stars", name: "Starry Camp", region: "sahel", at: 5470, emoji: "✨", note: "No lights for miles. So many stars." },
  // Sri Lankan Hills
  { id: "tea", name: "Tea Terraces", region: "srilanka", at: 5700, emoji: "🍵", note: "Green stripes all the way up the hills." },
  { id: "cinnamon", name: "Cinnamon Garden", region: "srilanka", at: 5950, emoji: "🍂", note: "The whole garden smelled like cinnamon." },
  { id: "gathering", name: "Great Gathering", region: "srilanka", at: 6200, emoji: "👪", note: "Hundreds of elephants met at the lake. What a party!" },
  { id: "lionrock", name: "Lion Rock", region: "srilanka", at: 6450, emoji: "🏰", note: "A palace on top of a giant rock." },
  { id: "stilt", name: "Stilt Fishermen", region: "srilanka", at: 6700, emoji: "🎣", note: "Fishermen balanced on poles in the sea." },
  { id: "arches", name: "Nine Arches Bridge", region: "srilanka", at: 6950, emoji: "🚂", note: "A blue train rolled across the old bridge." },
  // Assam Grasslands
  { id: "tallgrass", name: "Tall Grass", region: "assam", at: 7200, emoji: "🌾", note: "The grass was taller than {name}!" },
  { id: "rhino", name: "Rhino Meadow", region: "assam", at: 7470, emoji: "🦏", note: "A rhino and {name} stared at each other. Then both left." },
  { id: "estate", name: "Tea Garden", region: "assam", at: 7730, emoji: "☕", note: "Tea pickers waved from the bushes." },
  { id: "brahmaputra", name: "Brahmaputra Bank", region: "assam", at: 8000, emoji: "⛵", note: "The river was so wide it looked like the sea." },
  { id: "stilthouse", name: "Bamboo Village", region: "assam", at: 8270, emoji: "🛖", note: "Houses on stilts, and a festival drum." },
  { id: "swampdeer", name: "Swamp Deer Pond", region: "assam", at: 8530, emoji: "🦌", note: "Swamp deer splashed. {name} splashed louder." },
  // Nepal Terai
  { id: "sal", name: "Sal Forest", region: "nepal", at: 8800, emoji: "🌲", note: "Tall straight trees, and birds everywhere." },
  { id: "flags", name: "Prayer Flag Bridge", region: "nepal", at: 9080, emoji: "🎏", note: "Bright flags fluttered over a rope bridge." },
  { id: "croc", name: "Crocodile River", region: "nepal", at: 9370, emoji: "🐊", note: "{name} walked very, very quietly here." },
  { id: "tharu", name: "Tharu Village", region: "nepal", at: 9650, emoji: "🏡", note: "{name} was given a flower garland." },
  { id: "tiger", name: "Tiger Tracks", region: "nepal", at: 9930, emoji: "🐅", note: "Big paw prints in the mud. {name} kept walking." },
  { id: "himalaya", name: "Himalaya View", region: "nepal", at: 10220, emoji: "🗻", note: "Snowy mountains touching the sky." },
  // Borneo Rainforest
  { id: "mangrove", name: "Mangrove Maze", region: "borneo", at: 10500, emoji: "🌱", note: "Roots like tangled spaghetti." },
  { id: "orangutan", name: "Orangutan Treetop", region: "borneo", at: 10800, emoji: "🦧", note: "An orangutan swung right over {name}." },
  { id: "hornbill", name: "Hornbill Call", region: "borneo", at: 11100, emoji: "🐦", note: "A hornbill honked like a car horn." },
  { id: "rafflesia", name: "Giant Flower", region: "borneo", at: 11400, emoji: "🌺", note: "The biggest flower in the world. Very stinky!" },
  { id: "cousins", name: "River of Cousins", region: "borneo", at: 11700, emoji: "🚣", note: "Pygmy elephant cousins splashed in the river!" },
  { id: "kinabalu", name: "Cloud Mountain", region: "borneo", at: 12000, emoji: "⛰️", note: "Clouds wrapped around the mountain top." },
  // Homeward Kerala (the finale)
  { id: "backwaters", name: "Backwater Boats", region: "homeward", at: 12300, emoji: "⛴️", note: "Houseboats drifted along the backwaters." },
  { id: "coconut", name: "Coconut Coast", region: "homeward", at: 12720, emoji: "🥥", note: "{name} found a coconut. Couldn't open it." },
  { id: "spice", name: "Spice Market", region: "homeward", at: 13140, emoji: "🌶️", note: "Pepper, cardamom, and one big sneeze." },
  { id: "festival", name: "Temple Festival", region: "homeward", at: 13560, emoji: "🪔", note: "Drums, lamps, and elephants in golden caps." },
  { id: "monsoon", name: "Monsoon Rain", region: "homeward", at: 13980, emoji: "🌧️", note: "Warm rain. {name} danced in it." },
  { id: "home", name: "Home with the Herd", region: "homeward", at: 14400, emoji: "💞", note: "{name} found the herd again. Home at last." },
];

export type Sighting = [text: string, emoji: string];

export const SIGHTINGS: Record<RegionId, Sighting[]> = {
  kerala: [["a kingfisher", "🐦"], ["a peacock showing off", "🦚"], ["monsoon puddles", "🌧️"], ["a sleepy sloth bear", "🐻"], ["a giant jackfruit", "🍈"], ["a shy deer", "🦌"]],
  thai: [["a lazy water buffalo", "🐃"], ["floating lanterns", "🏮"], ["a gecko on a wall", "🦎"], ["a mango tree", "🥭"], ["a long-tail boat", "🛶"], ["a sleepy cat", "🐈"]],
  serengeti: [["zebras in a line", "🦓"], ["a lion yawning", "🦁"], ["pink flamingos", "🦩"], ["a busy dung beetle", "🐞"], ["a baobab tree", "🌳"], ["a meerkat lookout", "🐿️"]],
  okavango: [["a hippo yawning", "🦛"], ["a crocodile pretending to be a log", "🐊"], ["a heron fishing", "🪶"], ["a family of warthogs", "🐗"], ["a buffalo herd", "🐃"], ["a reed frog", "🐸"]],
  namib: [["an oryx with long horns", "🦌"], ["a beetle collecting fog", "🪲"], ["a sidewinding snake", "🐍"], ["a fairy circle", "⭕"], ["a jackal at sunset", "🐺"], ["sand blowing off a dune", "🌬️"]],
  congo: [["a bright parrot", "🦜"], ["a chimpanzee family", "🐒"], ["a giant snail", "🐌"], ["glowing fungus", "🍄"], ["a tree frog", "🐸"], ["a leopard's spots in the leaves", "🐆"]],
  sahel: [["a camel train", "🐪"], ["a fennec fox's big ears", "🦊"], ["a dust devil", "🌪️"], ["a vulture circling", "🦅"], ["a market full of colours", "🧺"], ["a tortoise taking its time", "🐢"]],
  srilanka: [["a leopard napping in a tree", "🐆"], ["a sloth bear", "🐻"], ["a monkey stealing fruit", "🐒"], ["a sea turtle", "🐢"], ["a tuk-tuk", "🛺"], ["a peacock dance", "🦚"]],
  assam: [["a one-horned rhino", "🦏"], ["a wild buffalo", "🐃"], ["a river dolphin", "🐬"], ["a pelican", "🪿"], ["a tea picker's basket", "🧺"], ["a golden langur", "🐒"]],
  nepal: [["a mugger crocodile", "🐊"], ["a sloth bear", "🐻"], ["a peacock", "🦚"], ["a gharial's long nose", "🐊"], ["a monk in orange", "🧡"], ["a yak far away", "🐂"]],
  borneo: [["a proboscis monkey", "🐒"], ["a flying lizard", "🦎"], ["a clouded leopard", "🐆"], ["a pitcher plant", "🌱"], ["a hornbill pair", "🐦"], ["a sun bear", "🐻"]],
  homeward: [["a houseboat", "⛴️"], ["Chinese fishing nets", "🎣"], ["a snake boat race", "🚣"], ["a lamp-lit temple", "🪔"], ["a coconut climber", "🥥"], ["a kathakali dancer", "🎭"]],
};

export interface Age {
  at: number;
  label: string;
  /** Visual scale of the calf. */
  grow: number;
}

export const AGES: Age[] = [
  { at: 0, label: "Newborn calf", grow: 0.92 },
  { at: 120, label: "Wobbly calf", grow: 1.0 },
  { at: 300, label: "Playful calf", grow: 1.07 },
  { at: 600, label: "Young elephant", grow: 1.12 },
  { at: 2400, label: "Brave young elephant", grow: 1.16 },
  { at: 6000, label: "Big sibling", grow: 1.2 },
  { at: 10_000, label: "Seasoned traveller", grow: 1.23 },
  { at: 14_400, label: "Wise elephant", grow: 1.26 },
];

export const WALK_THOUGHTS = ["Step by step 🐾", "I can smell water…", "We're doing great!", "Hmm hmm hmm 🎵", "Almost there?", "Look, a butterfly!", "Keep going, I'm with you"];
export const POKE_THOUGHTS = ["Boop! 🎶", "Hi! Walk with me?", "Hehe, that tickles", "Where are we going today?", "I love you 🩷"];
export const SPLASH_THOUGHTS = ["Splash! 💦", "Wheee!", "Cool water!", "Again! Again!"];

export const WEATHERS = [
  { id: "clear", label: "Clear", icon: "☀️", hint: "Sunny skies" },
  { id: "windy", label: "Windy", icon: "🍃", hint: "Leaves on the breeze" },
  { id: "rainy", label: "Rainy", icon: "🌧️", hint: "Cozy rain and puddles" },
  { id: "snowy", label: "Snowfall", icon: "❄️", hint: "Quiet falling snow" },
] as const;

/** Extra things the calf says while walking in each weather. */
export const WEATHER_THOUGHTS: Record<"clear" | "windy" | "rainy" | "snowy", string[]> = {
  clear: [],
  windy: ["Whoosh! My ears are flapping 🍃", "The wind is pushing us along!", "Hold on to your leaves!"],
  rainy: ["I love puddles! 💦", "Pitter patter, pitter patter…", "My ears make great umbrellas ☔"],
  snowy: ["Snowflakes on my trunk ❄️", "Brrr! Walking keeps us warm", "My first snow walk!"],
};

export const FOCUS_CHOICES = [15, 25, 45, 60];

/** Shown on share cards. Change these to the real social account and hashtag. */
export const SHARE_HANDLE = "@littletusk.app";
export const SHARE_HASHTAG = "#LittleTusk";
export const DEFAULT_NAME = "Pebble";

/** Minutes needed to finish the whole journey. */
export const JOURNEY_MINUTES = STOPS[STOPS.length - 1].at;
