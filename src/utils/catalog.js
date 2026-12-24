export function filterAndSortDevices(devices, searchTerm, filters, sortBy) {
  const result = devices.filter(device => {
    if (device.isTradeIn) return false;
    const matchSearch = device.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchRam = filters.ram ? device.ram === filters.ram : true;
    const matchStorage = filters.storage ? device.storage === filters.storage : true;
    const matchBrand = filters.brand ? device.brand === filters.brand : true;

    // Filter Rentang Harga
    const price = Number(device.price) || 0;
    const matchMinPrice = filters.minPrice !== '' && !isNaN(Number(filters.minPrice))
      ? price >= Number(filters.minPrice)
      : true;
    const matchMaxPrice = filters.maxPrice !== '' && !isNaN(Number(filters.maxPrice))
      ? price <= Number(filters.maxPrice)
      : true;

    return matchSearch && matchRam && matchStorage && matchBrand && matchMinPrice && matchMaxPrice;
  });
  if (sortBy === 'price-low') result.sort((a, b) => a.price - b.price);
  else if (sortBy === 'price-high') result.sort((a, b) => b.price - a.price);
  else result.sort((a, b) => b.id.localeCompare(a.id));
  return result;
}
