export class DashboardData {
  constructor({
    totalProducts,
    totalStockValue,
    totalSales,
    lowStockCount,
    recentSales,
    lowStockProducts,
  }) {
    this.totalProducts = totalProducts;
    this.totalStockValue = totalStockValue;
    this.totalSales = totalSales;
    this.lowStockCount = lowStockCount;
    this.recentSales = recentSales;
    this.lowStockProducts = lowStockProducts;
  }

  static fromJson(json) {
    return new DashboardData({
      totalProducts: json.totalProducts || 0,
      totalStockValue:
        typeof json.totalStockValue === 'number'
          ? json.totalStockValue
          : parseFloat(json.totalStockValue || 0),
      totalSales:
        typeof json.totalSales === 'number' ? json.totalSales : parseFloat(json.totalSales || 0),
      lowStockCount: json.lowStockCount || 0,
      recentSales: Array.isArray(json.recentSales) ? json.recentSales : [],
      lowStockProducts: Array.isArray(json.lowStockProducts) ? json.lowStockProducts : [],
    });
  }

  toJson() {
    return {
      totalProducts: this.totalProducts,
      totalStockValue: this.totalStockValue,
      totalSales: this.totalSales,
      lowStockCount: this.lowStockCount,
      recentSales: this.recentSales,
      lowStockProducts: this.lowStockProducts,
    };
  }
}

