export const cards = [
  {
    id: "ember",
    name: "Ember Salt",
    element: "fire",
    technique: "Flash Boil",
    rule: "+4 Quality if both workshops finish for the same order.",
    bonus: { same: 4, different: 0 },
  },
  {
    id: "azure",
    name: "Azure Moss",
    element: "water",
    technique: "Specialty Brew",
    rule: "+4 Quality if the workshops finish for different orders.",
    bonus: { same: 0, different: 4 },
  },
  {
    id: "moon",
    name: "Moon Chalk",
    element: "earth",
    technique: "Stabilize",
    rule: "+1 Quality with either outcome.",
    bonus: { same: 1, different: 1 },
  },
];

const orders = {
  fire: { title: "Warming Draught", element: "fire" },
  water: { title: "Cooling Tonic", element: "water" },
  earth: { title: "Stone Sealant", element: "earth" },
};

export const markets = [
  [orders.water, orders.earth],
  [orders.earth, orders.fire],
  [orders.fire, orders.water],
];

export function cardById(id) {
  return cards.find((card) => card.id === id);
}

export function unusedCards(pitch) {
  return cards.filter((card) => card.id !== pitch.card);
}

export function fallbackPitch(market) {
  return { order: 0, card: cards.find((card) => card.element === market[0].element).id };
}

export function fallbackFinish(market, pitch) {
  const available = unusedCards(pitch);
  const preferred = available.find((card) => card.element === market[1 - pitch.order].element);
  return { mode: "pivot", card: (preferred ?? available[0]).id };
}

export function deliveryOrder(pitch, finish) {
  return finish.mode === "pivot" ? 1 - pitch.order : pitch.order;
}

export function brew(market, pitch, finish, rivalOrder) {
  const orderIndex = deliveryOrder(pitch, finish);
  const order = market[orderIndex];
  const usedCard = cardById(finish.card);
  const pivoted = finish.mode === "pivot";
  const ingredient = pivoted ? usedCard : cardById(pitch.card);
  const match = Number(ingredient.element === order.element);
  const rush = pivoted ? 2 : 0;
  const techniquePoints = pivoted ? 0 : usedCard.bonus[orderIndex === rivalOrder ? "same" : "different"];
  return {
    orderIndex,
    order,
    ingredient,
    technique: pivoted ? null : usedCard.technique,
    match,
    rush,
    techniquePoints,
    quality: match + rush + techniquePoints,
  };
}

export function resolveDeliveries(market, pitches, finishes) {
  const destinations = pitches.map((pitch, index) => deliveryOrder(pitch, finishes[index]));
  const deliveries = pitches.map((pitch, index) => brew(market, pitch, finishes[index], destinations[1 - index]));
  const contested = destinations[0] === destinations[1];
  return deliveries.map((delivery, index) => {
    const customerBonus = contested && delivery.quality > deliveries[1 - index].quality ? 2 : 0;
    return { ...delivery, customerBonus, score: delivery.quality + customerBonus };
  });
}

export function scoreDay(day, seals, deliveries) {
  const final = day === markets.length - 1;
  const totals = deliveries.map((delivery, index) => delivery.score + (final ? seals[index] : 0));
  const winner = totals[0] === totals[1] ? null : Number(totals[1] > totals[0]);
  const nextSeals = seals.map((count, index) => count + Number(!final && winner === index));
  return { final, totals, winner, nextSeals };
}

function candidateFinishes(pitch) {
  return unusedCards(pitch).flatMap((card) =>
    ["stay", "pivot"].map((mode) => ({ card: card.id, mode })),
  );
}

export function rivalPitch(market, random = Math.random) {
  const order = Math.floor(random() * market.length);
  const preferred = cards.find((card) => card.element === market[order].element);
  const alternatives = cards.filter((card) => card.id !== preferred.id);
  const chosen = random() < 0.78 ? preferred : alternatives[Math.floor(random() * alternatives.length)];
  return { order, card: chosen.id };
}

export function rivalFinish(market, pitches, day, seals, random = Math.random) {
  const yours = candidateFinishes(pitches[0]);
  const theirs = candidateFinishes(pitches[1]);
  const weights = theirs.map((rivalMove) => {
    const sum = yours.reduce((utility, yourMove) => {
      const deliveries = resolveDeliveries(market, pitches, [yourMove, rivalMove]);
      const { totals } = scoreDay(day, seals, deliveries);
      const margin = totals[1] - totals[0];
      return utility + 2 * Math.sign(margin) + 0.25 * margin;
    }, 0);
    return Math.exp(sum / yours.length);
  });
  let roll = random() * weights.reduce((total, weight) => total + weight, 0);
  for (const [index, weight] of weights.entries()) {
    roll -= weight;
    if (roll < 0) return theirs[index];
  }
  return theirs.at(-1);
}
