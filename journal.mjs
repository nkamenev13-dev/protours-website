import { champagneTransportArticle } from './articles/champagne-transport.mjs';
import { montSaintMichelTransportArticle } from './articles/mont-saint-michel-transport.mjs';

// Add articles here. Keep the slug stable; only supplied languages are generated.
// Drafts are excluded from navigation, generated pages and the sitemap.
export const journal = {
  en: {
    name: 'Travel Journal', title: 'Day trips from Paris, thoughtfully planned',
    description: 'Practical guides to choosing and planning a day trip from Paris, from Champagne and Normandy to the Loire Valley.',
    intro: 'A little planning makes room for a better journey. Explore our guides to destinations, itineraries and the details to consider before you leave Paris.',
    read: 'Read the guide', all: 'All travel guides', category: 'PLANNING YOUR TRIP',
    author: 'By the ProTours team', published: 'Published', updated: 'Updated', minutes: 'min read',
    contents: 'In this guide', related: 'Plan your day with ProTours',
    relatedIntro: 'Explore the itinerary, check the group size and send us your preferred date. All ProTours tours are conducted in English.',
    sources: 'Further reading', homeTitle: 'Before you set off', homeIntro: 'Ideas and practical advice for your next day outside Paris.',
  },
  fr: {
    name: 'Carnet de voyage', title: 'Bien préparer son excursion depuis Paris',
    description: 'Des guides pratiques pour choisir et préparer une excursion depuis Paris, de la Champagne à la Normandie et aux châteaux de la Loire.',
    intro: 'Quelques repères pour mieux profiter du voyage. Découvrez nos conseils pour choisir une destination, préparer votre itinéraire et organiser votre journée au départ de Paris.',
    read: 'Lire le guide', all: 'Tous les guides', category: 'PRÉPARER SON VOYAGE',
    author: 'Par l’équipe ProTours', published: 'Publié le', updated: 'Mis à jour le', minutes: 'min de lecture',
    contents: 'Dans ce guide', related: 'Préparez votre journée avec ProTours',
    relatedIntro: 'Découvrez le programme, vérifiez la taille du groupe et envoyez-nous votre date souhaitée. Toutes les excursions ProTours se déroulent en anglais.',
    sources: 'Pour aller plus loin', homeTitle: 'Avant de partir', homeIntro: 'Des idées et des conseils pratiques pour votre prochaine escapade hors de Paris.',
  },
};

export const articles = [montSaintMichelTransportArticle, champagneTransportArticle, {
  slug: 'day-trips-from-paris-guide', status: 'published',
  published: '2026-12-01', updated: '2026-12-01', cover: 'normandy.jpg',
  related: ['champagne', 'rouen-etretat', 'loire'],
  en: {
    title: 'How to choose a day trip from Paris',
    description: 'Compare Champagne, Normandy, Mont-Saint-Michel, the Loire Valley and Bruges, with a practical checklist for planning a private day trip from Paris.',
    coverAlt: 'Chalk cliffs and the sea at Étretat in Normandy',
    intro: 'A day outside Paris can mean vineyards, a historic town, the coast or a château. The right choice depends on what you want to experience and how much of the day you want to spend travelling. Start with one priority, then build the itinerary around it.',
    sections: [
      { id: 'destination', title: 'Choose the experience before the destination', html: `<p>For a day centred on wine, consider <a href="champagne.html">Champagne</a>. Tell us whether you are most interested in tasting, visiting cellars or seeing the vineyards. The confirmed programme should identify the visits and tastings included; do not assume every stop offers the same experience. For the transport decision, see our <a href="champagne-from-paris-train-or-private-tour.html">comparison of the train and a private Champagne tour from Paris</a>.</p>
        <p>For Normandy, decide how you want to divide your time between town and coast. <a href="rouen-etretat.html">Rouen and Étretat</a> combines a historic centre with coastal scenery. <a href="etretat-deauville-trouville.html">Étretat, Deauville and Trouville</a> puts the seaside at the heart of the day. If walking is important to you, discuss the route and conditions before confirming the trip.</p>
        <p>If architecture and gardens are your priority, explore the <a href="loire.html">Loire Valley itinerary</a>. The region includes châteaux such as Chambord, Chenonceau and Amboise, but a day trip needs a defined selection. Check which interiors and gardens are included rather than treating every château as a guaranteed visit.</p>
        <p>For a different setting, compare the <a href="mont-saint-michel-calvados.html">Mont-Saint-Michel trip</a> with <a href="bruges.html">Bruges</a>. Read the individual programme carefully: the stops, time available and walking requirements matter more than the destination name alone.</p>` },
      { id: 'time', title: 'Allow for the whole day, not just the visits', html: `<p>Check the duration on the tour page and what that duration covers. Time on the road, visits, lunch and the return journey all form part of the day. A longer list of stops leaves less time in each place.</p><p>If you have a dinner reservation, train or flight that evening, mention it when you enquire. Ask whether the planned return leaves enough margin for your onward arrangements; avoid planning around an exact return time that has not been confirmed.</p>` },
      { id: 'group', title: 'Plan around the people travelling', html: `<p>A private trip lets you discuss the programme for your own party. Share the number of adults and children, any child-seat requirements and any limits on walking or stairs. Ask about access at the specific stops rather than assuming a private vehicle makes every visit accessible.</p><p>ProTours conducts its tours in English, including when you book through the French version of the website. Let everyone in your group know before choosing the itinerary.</p>` },
      { id: 'price', title: 'Compare the price for your actual group size', html: `<p>A catalogue price marked “from” is a starting point. On a tour page, enter your group size to see the displayed per-person price and group total. Check the minimum number of participants as well.</p><p>Before paying, read both the inclusions and exclusions. Ask about admissions, tastings, meals and any optional activities that matter to you. Your written confirmation should make clear what the agreed price covers.</p>` },
      { id: 'checklist', title: 'A checklist before you send your request', html: `<ul><li>Your preferred date and the number of travellers.</li><li>The destination and the one experience you most want to include.</li><li>Pickup details and any onward plans that affect your return.</li><li>Walking, accessibility or child-seat requirements.</li><li>Questions about tickets, tastings, lunch and cancellation terms.</li></ul><p>With ProTours, you send an enquiry first. We confirm availability by email and send the agreed details, price and payment link. Your initial request does not reserve the date or take a payment.</p>` },
    ],
    sources: [
      ['Champagne: vineyards, villages and heritage — France.fr', 'https://www.france.fr/fr/destination/la-champagne/'],
      ['The Loire Valley castles — Blois Chambord Tourist Office', 'https://www.bloischambord.com/en/discover-the-destination/the-loire-valley-castles/'],
    ],
  },
  fr: {
    title: 'Comment choisir une excursion à la journée depuis Paris',
    description: 'Champagne, Normandie, Mont-Saint-Michel, vallée de la Loire ou Bruges : comparez les destinations et préparez votre excursion privée depuis Paris.',
    coverAlt: 'Les falaises de craie et la mer à Étretat, en Normandie',
    intro: 'Une journée hors de Paris peut vous mener vers les vignobles, une ville historique, le littoral ou un château. Le bon choix dépend de vos envies et du temps que vous souhaitez consacrer aux trajets. Commencez par une priorité, puis construisez le programme autour de celle-ci.',
    sections: [
      { id: 'destination', title: 'Choisir une expérience avant une destination', html: `<p>Pour une journée autour du vin, découvrez la <a href="champagne.html">Champagne</a>. Précisez si vous privilégiez les dégustations, les visites de caves ou les paysages de vignobles. Le programme confirmé doit indiquer les visites et dégustations incluses : toutes les étapes ne proposent pas la même expérience. Pour choisir votre transport, consultez notre <a href="champagne-from-paris-train-or-private-tour.html">comparaison entre le train et une excursion privée en Champagne depuis Paris</a>.</p>
        <p>En Normandie, réfléchissez au temps que vous souhaitez passer en ville et en bord de mer. <a href="rouen-etretat.html">Rouen et Étretat</a> associe un centre historique aux paysages du littoral. <a href="etretat-deauville-trouville.html">Étretat, Deauville et Trouville</a> place la côte au cœur de la journée. Si vous souhaitez marcher, échangez sur le parcours et ses conditions avant de confirmer.</p>
        <p>Si vous préférez l’architecture et les jardins, consultez le <a href="loire.html">programme dans la vallée de la Loire</a>. La région compte notamment Chambord, Chenonceau et Amboise, mais une excursion à la journée demande de faire des choix. Vérifiez les intérieurs et jardins inclus sans considérer chaque château comme une visite garantie.</p>
        <p>Pour un autre cadre, comparez le <a href="mont-saint-michel-calvados.html">Mont-Saint-Michel</a> et <a href="bruges.html">Bruges</a>. Lisez le programme de chaque excursion : les étapes, le temps sur place et la marche prévue comptent davantage que le seul nom de la destination.</p>` },
      { id: 'time', title: 'Prévoir la journée entière, trajets compris', html: `<p>Consultez la durée indiquée sur la fiche et vérifiez ce qu’elle comprend. La route, les visites, le déjeuner et le retour font tous partie de la journée. Multiplier les étapes réduit le temps disponible dans chacune.</p><p>Si vous avez un dîner réservé, un train ou un avion le soir, signalez-le dans votre demande. Demandez si le retour prévu laisse une marge suffisante pour la suite de votre voyage. Ne vous appuyez pas sur une heure précise qui n’a pas été confirmée.</p>` },
      { id: 'group', title: 'Tenir compte des personnes qui voyagent', html: `<p>Une excursion privée permet de discuter du programme pour votre groupe. Précisez le nombre d’adultes et d’enfants, les besoins de sièges enfants et les éventuelles difficultés avec la marche ou les escaliers. Vérifiez l’accès à chaque lieu : disposer d’un véhicule privé ne rend pas toutes les visites accessibles.</p><p>Les excursions ProTours se déroulent en anglais, même si vous réservez depuis la version française du site. Informez les membres de votre groupe avant de choisir le programme.</p>` },
      { id: 'price', title: 'Comparer le tarif pour votre groupe', html: `<p>Le prix « à partir de » dans le catalogue est un point de départ. Sur la fiche, saisissez le nombre de participants pour voir le tarif affiché par personne et le total du groupe. Vérifiez aussi le nombre minimum de participants.</p><p>Avant de payer, consultez les prestations incluses et non incluses. Posez vos questions sur les entrées, dégustations, repas et activités facultatives qui vous intéressent. La confirmation écrite doit préciser ce que comprend le tarif convenu.</p>` },
      { id: 'checklist', title: 'Les informations à préparer pour votre demande', html: `<ul><li>La date souhaitée et le nombre de participants.</li><li>La destination et l’expérience qui vous tient le plus à cœur.</li><li>Le lieu de prise en charge et les impératifs pour le retour.</li><li>Les besoins concernant la marche, l’accessibilité ou les sièges enfants.</li><li>Vos questions sur les billets, dégustations, le déjeuner et les conditions d’annulation.</li></ul><p>Avec ProTours, vous envoyez d’abord une demande. Nous confirmons la disponibilité par e-mail avec les détails convenus, le prix et le lien de paiement. La demande initiale ne réserve pas la date et ne déclenche aucun paiement.</p>` },
    ],
    sources: [
      ['La Champagne : vignobles, villages et patrimoine — France.fr', 'https://www.france.fr/fr/destination/la-champagne/'],
      ['Les châteaux de la Loire — Office de tourisme Blois Chambord', 'https://www.bloischambord.com/decouvrir-la-destination/nos-chateaux-de-la-loire/visiter-nos-chateaux-de-loire/'],
    ],
  },
}];
