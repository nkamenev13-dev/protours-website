// Editorial EN landing-page copy. Operational itinerary, pricing and inclusions stay in the tour sheet.
export const tourSeo = {
  champagne: {
    title: 'Private Champagne Tour from Paris: Reims & Épernay',
    description: 'Plan a private Champagne day trip from Paris to Épernay, Hautvillers and Reims. Tours in English with Paris hotel pickup. Request availability.',
    heading: 'A private Champagne day trip from Paris',
    intro: 'Explore Champagne with your own group on a day trip from Paris. This itinerary brings together Épernay, Hautvillers and Reims, with a tasting at Leclerc Briant and time along the Avenue de Champagne. Boutique stops are distinct from guided cellar visits: check the itinerary and inclusions below before choosing your date.',
    guide: ['champagne-from-paris-train-or-private-tour', 'Compare the train and a private Champagne tour'],
    keywords: ['private champagne tour from paris', 'champagne day trip from paris', 'champagne wine tour from paris', 'reims and epernay tour from paris', 'paris to reims private tour', 'private champagne tasting tour from paris'],
  },
  'mont-saint-michel-calvados': {
    title: 'Private Mont-Saint-Michel Day Trip from Paris',
    description: 'Visit Mont-Saint-Michel on a private day trip from Paris, with hotel pickup and a guided village walk. Abbey admission is extra. Request your date.',
    heading: 'A private day tour to Mont-Saint-Michel',
    intro: 'Choose a private Mont-Saint-Michel day trip from Paris for your own group, with hotel pickup and a return to Paris in the evening. The visit combines a guided village walk with time for lunch and an optional abbey visit. Abbey admission is not included. This is a long day with walking and stairs; review the travel and walking information below.',
    keywords: ['mont saint michel day trip from paris', 'private mont saint michel tour from paris', 'mont saint michel tour from paris', 'day tours from paris to mont saint michel', 'mont st michel tour from paris', 'private mont saint michel day tour'],
  },
  'rouen-etretat': {
    title: 'Private Rouen & Étretat Day Trip from Paris',
    description: 'Explore Rouen’s old town and Étretat’s cliffs on a private Normandy day trip from Paris. Tours in English with hotel pickup. Request availability.',
    heading: 'Rouen history and Étretat cliffs in one day',
    intro: 'This private Normandy day trip from Paris pairs a morning in Rouen with an afternoon in Étretat. Choose it for medieval streets, Rouen Cathedral and the Gros-Horloge as well as coastal scenery. The cliff viewpoint walk depends on weather and trail conditions. For a route focused on seaside towns instead of Rouen, compare the alternative below.',
    related: ['etretat-deauville-trouville', 'Compare Étretat, Deauville and Trouville'],
    keywords: ['rouen etretat day trip from paris', 'private rouen etretat tour', 'rouen and etretat tour from paris', 'normandy day trip from paris rouen etretat', 'rouen cathedral tour from paris', 'etretat cliffs private tour from paris'],
  },
  'etretat-deauville-trouville': {
    title: 'Private Étretat, Deauville & Trouville Tour from Paris',
    description: 'Discover Étretat, Deauville and Trouville on a private Normandy coast day trip from Paris. See cliff viewpoints, the fishing port and the boardwalk.',
    heading: 'A Normandy coast day trip from Paris',
    intro: 'Visit Étretat, Trouville-sur-Mer and Deauville on a private day trip from Paris. This route focuses on the coast: chalk cliffs, a fishing port and Deauville’s boardwalk. Cliff access depends on conditions, and the fish market stop depends on opening hours. If you prefer a historic city alongside Étretat, consider the Rouen route.',
    related: ['rouen-etretat', 'Compare Rouen and Étretat'],
    keywords: ['etretat deauville trouville tour from paris', 'private normandy coast tour from paris', 'etretat day trip from paris', 'deauville trouville day trip from paris', 'etretat deauville private tour', 'normandy seaside tour from paris'],
  },
  loire: {
    title: 'Private Loire Valley Castles Day Trip from Paris',
    description: 'Visit Chambord, Chenonceau and Amboise on a private Loire Valley day trip from Paris. Paris hotel pickup; château admission is extra. Request your date.',
    heading: 'Three Loire Valley châteaux on a private day trip',
    intro: 'Travel from Paris to Chambord, Chenonceau and the Royal Château of Amboise in one day. This private Loire Valley castles itinerary suits visitors who want three château stops with a return to Paris that evening. It is a full-day route, not a multi-day holiday. Château entry tickets and a guide inside the châteaux are not included in the base service.',
    keywords: ['private loire valley tour from paris', 'loire valley castles day trip from paris', 'loire valley private tour', 'chambord chenonceau amboise tour from paris', 'private loire valley castles tour', 'loire valley day tour from paris'],
  },
  bruges: {
    title: 'Private Bruges Day Trip from Paris',
    description: 'Book a private Bruges day trip from Paris with hotel pickup, a canal boat trip, chocolate museum admission and beer tasting included. Request your date.',
    heading: 'Visit Bruges from Paris with your own group',
    intro: 'A private Bruges day trip from Paris gives your group a full day in Belgium with a return to Paris in the evening. Explore the historic centre and canals with a canal boat trip, chocolate museum admission and beer tasting included. Lunch and personal expenses are extra. You can add a full-day guide for €250 for the whole group. The boat trip depends on weather and operating conditions.',
    keywords: ['bruges day trip from paris', 'private bruges tour from paris', 'paris to bruges private day trip', 'bruges belgium day trip from paris', 'private day tour paris to bruges', 'bruges day trip with private driver from paris'],
  },
};

export function tourSearchContent(slug) {
  const data = tourSeo[slug];
  if (!data) return '';
  return `<section id="planning-your-tour" class="tour-section"><h2>${data.heading}</h2><p>${data.intro}</p>${data.guide ? `<p><a href="${data.guide[0]}.html">${data.guide[1]}</a></p>` : ''}${data.related ? `<p><a href="${data.related[0]}.html">${data.related[1]}</a></p>` : ''}</section>`;
}
