const labelCollator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: 'base',
});

export const sortByLabel = (items, getLabel = (item) => item?.name ?? item) => {
  return [...items].sort((first, second) => {
    const firstLabel = String(getLabel(first) ?? '').trim();
    const secondLabel = String(getLabel(second) ?? '').trim();
    const firstIsEmpty = firstLabel.length === 0;
    const secondIsEmpty = secondLabel.length === 0;

    if (firstIsEmpty !== secondIsEmpty) return firstIsEmpty ? 1 : -1;

    const firstIsNumeric = /^\d/.test(firstLabel);
    const secondIsNumeric = /^\d/.test(secondLabel);
    if (firstIsNumeric !== secondIsNumeric) return firstIsNumeric ? -1 : 1;

    return labelCollator.compare(firstLabel, secondLabel);
  });
};