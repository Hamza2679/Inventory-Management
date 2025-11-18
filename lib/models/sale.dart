class Sale {
  final String id;
  final String productId;
  final String productName;
  final int quantity;
  final double unitPrice;
  final double totalPrice;
  final String customerName;
  final String customerContact;
  final String soldBy;
  final DateTime saleDate;
  final DateTime createdAt;

  const Sale({
    required this.id,
    required this.productId,
    required this.productName,
    required this.quantity,
    required this.unitPrice,
    required this.totalPrice,
    required this.customerName,
    required this.customerContact,
    required this.soldBy,
    required this.saleDate,
    required this.createdAt,
  });

  factory Sale.fromJson(Map<String, dynamic> json) {
    return Sale(
      id: json['id'],
      productId: json['productId'],
      productName: json['productName'],
      quantity: json['quantity'],
      unitPrice: (json['unitPrice'] is int) ? (json['unitPrice'] as int).toDouble() : json['unitPrice'],
      totalPrice: (json['totalPrice'] is int) ? (json['totalPrice'] as int).toDouble() : json['totalPrice'],
      customerName: json['customerName'],
      customerContact: json['customerContact'],
      soldBy: json['soldBy'],
      saleDate: DateTime.parse(json['saleDate']),
      createdAt: DateTime.parse(json['createdAt']),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'productId': productId,
      'productName': productName,
      'quantity': quantity,
      'unitPrice': unitPrice,
      'totalPrice': totalPrice,
      'customerName': customerName,
      'customerContact': customerContact,
      'soldBy': soldBy,
      'saleDate': saleDate.toIso8601String(),
      'createdAt': createdAt.toIso8601String(),
    };
  }

  Sale copyWith({
    String? id,
    String? productId,
    String? productName,
    int? quantity,
    double? unitPrice,
    double? totalPrice,
    String? customerName,
    String? customerContact,
    String? soldBy,
    DateTime? saleDate,
    DateTime? createdAt,
  }) {
    return Sale(
      id: id ?? this.id,
      productId: productId ?? this.productId,
      productName: productName ?? this.productName,
      quantity: quantity ?? this.quantity,
      unitPrice: unitPrice ?? this.unitPrice,
      totalPrice: totalPrice ?? this.totalPrice,
      customerName: customerName ?? this.customerName,
      customerContact: customerContact ?? this.customerContact,
      soldBy: soldBy ?? this.soldBy,
      saleDate: saleDate ?? this.saleDate,
      createdAt: createdAt ?? this.createdAt,
    );
  }
}
