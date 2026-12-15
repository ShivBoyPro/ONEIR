// Qualitative genre families, balanced in OKLCH for a black canvas.
export const categoryPalette = {
  Drama: "#ea8b60",
  "Historical drama": "#d18e46",
  "Dramatic comedy": "#f79494",
  Comedy: "#e1c34b",
  "Action comedy": "#a9bd4b",
  "Crime comedy": "#e1a035",
  Romance: "#f780bc",
  "Romantic comedy": "#ffa0af",
  Crime: "#47c09c",
  "Neo-noir": "#808fee",
  Thriller: "#86c163",
  "Psychological thriller": "#c48bee",
  Mystery: "#35c5db",
  Action: "#ff7064",
  "Martial arts": "#f59d4f",
  Superhero: "#5fa7ff",
  Adventure: "#7ad59c",
  "Science fiction": "#52c1fb",
  Fantasy: "#ad8dfd",
  "Animated fantasy": "#e59ff6",
  Animation: "#31d5c5",
  Horror: "#eb5c86",
  "Supernatural horror": "#c372c7",
  "Psychological horror": "#e099d0",
  Documentary: "#9cb9a8",
  "Music documentary": "#82acba",
  Music: "#98b7f8",
  Musical: "#b19fff",
  Family: "#b1d372",
  War: "#ba9f54",
  Western: "#d38151",
};
export function categoryColor(category) {
  return categoryPalette[category] || "#a7aaa6";
}

// Dream categories reuse Cineverse's existing color families.
for (const [dream, genre] of Object.entries({
  Home: "Dramatic comedy",
  Travel: "Crime",
  Water: "Science fiction",
  Flight: "Fantasy",
  School: "Comedy",
  Nature: "Thriller",
  Music: "Romance",
  Work: "Documentary",
  Pursuit: "Horror",
  Loss: "Animated fantasy",
  Exploration: "Mystery",
  Friendship: "Drama",
  Memory: "Adventure",
  "Unfamiliar buildings": "Neo-noir",
}))
  categoryPalette[dream] = categoryPalette[genre];
