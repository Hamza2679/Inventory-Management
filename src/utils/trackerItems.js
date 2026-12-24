export const isEmptyItem = (item) => Number(item.currentQuantity) === 0;

// Items with quantity 0 are kept for remembering, but stay out of the list until
// they are asked for. A search always finds them, so nobody adds the same item twice.
export const splitTrackerItems = (items, { search = '', filter = 'all', showHidden = false } = {}) => {
  const query = search.trim().toLowerCase();
  const matching = items.filter((item) => item.name.toLowerCase().includes(query)
    && (filter === 'all' || Number(item.currentQuantity) <= 10));
  const empty = matching.filter(isEmptyItem);
  const emptyShown = showHidden || Boolean(query);
  return {
    inStock: matching.filter((item) => !isEmptyItem(item)),
    empty: emptyShown ? empty : [],
    hiddenCount: emptyShown ? 0 : empty.length,
    emptyCount: empty.length,
  };
};
