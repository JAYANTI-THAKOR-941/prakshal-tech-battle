// A card has one owner in each round. Moving a used card swaps the two matches.
export function matchCard(state, start, cards, index, card) {
  const next = { ...state }
  const previous = state[index]
  const owner = cards.findIndex((_, offset) => state[start + offset] === card)
  if (owner >= 0 && start + owner !== index) {
    if (cards.includes(previous)) next[start + owner] = previous
    else delete next[start + owner]
  }
  if (card) next[index] = card
  else delete next[index]
  return next
}
