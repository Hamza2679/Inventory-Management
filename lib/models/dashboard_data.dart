class DashboardData {
  final int totalProducts;
  final double totalStockValue;
  final double totalSales;
  final int lowStockCount;
  final List<Map<String, dynamic>> recentSales;
  final List<Map<String, dynamic>> lowStockProducts;

  const DashboardData({
    required this.totalProducts,
    required this.totalStockValue,
    required this.totalSales,
    required this.lowStockCount,
    required this.recentSales,
    required this.lowStockProducts,
  });

  factory DashboardData.fromJson(Map<String, dynamic> json) {
    return DashboardData(
      totalProducts: json['totalProducts'],
      totalStockValue: (json['totalStockValue'] is int) ? (json['totalStockValue'] as int).toDouble() : json['totalStockValue'],
      totalSales: (json['totalSales'] is int) ? (json['totalSales'] as int).toDouble() : json['totalSales'],
      lowStockCount: json['lowStockCount'],
      recentSales: List<Map<String, dynamic>>.from(json['recentSales']),
      lowStockProducts: List<Map<String, dynamic>>.from(json['lowStockProducts']),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'totalProducts': totalProducts,
      'totalStockValue': totalStockValue,
      'totalSales': totalSales,
      'lowStockCount': lowStockCount,
      'recentSales': recentSales,
      'lowStockProducts': lowStockProducts,
    };
  }
}
