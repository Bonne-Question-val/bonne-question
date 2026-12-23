/* Le bouton « Rejoindre le vocal ». Un seul salon occupé : il y mène. Aucun ou plusieurs : il mène au salon gaming.
   Alpha et Omega, réservés aux parties perso à deux équipes, ne sont jamais choisis. widget : le widget.json public du serveur Discord. */
export function choixVocal(widget) {
  const salons = (widget?.channels || []).filter((s) => /^\d+$/.test(s.id) && !/alpha|om[eé]ga/i.test(s.name)).map((s) => ({ id: s.id, nom: String(s.name).slice(0, 60), la: (widget.members || []).filter((m) => m.channel_id === s.id).length }));
  const occupes = salons.filter((s) => s.la);
  return (occupes.length === 1 && occupes[0]) || salons.find((s) => /gam(e|ing)/i.test(s.nom)) || occupes.sort((a, b) => b.la - a.la)[0] || null;
}
