export class Sale {
  constructor({
    id,
    productId,
    productName,
    quantity,
    unitPrice,
    totalPrice,
    costPrice,
    customerName,
    customerContact,
    soldBy,
    saleDate,
    createdAt,
    refundDate,
    refundReason,
    refundQuantity,
    refundedBy,
    // Ethiopian calendar fields
    saleDateEthiopian,
    saleDateEthiopianFormatted,
    refundDateEthiopian,
    refundDateEthiopianFormatted,
  }) {
    this.id = id;
    this.productId = productId;
    this.productName = productName;
    this.quantity = quantity;
    this.unitPrice = unitPrice;
    this.totalPrice = totalPrice;
    // Cost of the whole sale (all units), null when it is not known
    this.costPrice = costPrice;
    this.customerName = customerName;
    this.customerContact = customerContact;
    this.soldBy = soldBy;
    this.saleDate = saleDate;
    this.createdAt = createdAt;
    this.refundDate = refundDate;
    this.refundReason = refundReason;
    // A sale can be refunded in parts
    this.refundQuantity = refundQuantity || 0;
    this.remainingQuantity = Math.max(0, quantity - this.refundQuantity);
    this.isRefunded = this.refundQuantity > 0;
    this.isFullyRefunded = this.isRefunded && this.remainingQuantity === 0;
    this.refundedBy = refundedBy;
    // Ethiopian calendar fields
    this.saleDateEthiopian = saleDateEthiopian;
    this.saleDateEthiopianFormatted = saleDateEthiopianFormatted;
    this.refundDateEthiopian = refundDateEthiopian;
    this.refundDateEthiopianFormatted = refundDateEthiopianFormatted;
  }

  static fromJson(json) {
    return new Sale({
      id: json.id || json._id,
      productId: json.productId || json.product_id,
      productName: json.productName || json.product_name,
      quantity: json.quantity,
      unitPrice:
        typeof json.unitPrice === 'number'
          ? json.unitPrice
          : typeof json.unit_price === 'number'
          ? json.unit_price
          : parseFloat(json.unitPrice || json.unit_price),
      totalPrice:
        typeof json.totalPrice === 'number'
          ? json.totalPrice
          : typeof json.total_price === 'number'
          ? json.total_price
          : parseFloat(json.totalPrice || json.total_price),
      costPrice: (json.costPrice ?? json.cost_price) == null ? null : Number(json.costPrice ?? json.cost_price),
      customerName: json.customerName || json.customer_name,
      customerContact: json.customerContact || json.customer_contact,
      soldBy: json.soldBy || json.sold_by,
      saleDate: json.saleDate ? new Date(json.saleDate) : new Date(json.sale_date),
      createdAt: json.createdAt ? new Date(json.createdAt) : new Date(json.created_at),
      refundDate: (json.refundDate || json.refunded_at) ? new Date(json.refundDate || json.refunded_at) : null,
      refundReason: json.refundReason || json.refund_reason || null,
      refundQuantity: Number(json.refundQuantity ?? json.refunded_quantity ?? 0),
      refundedBy: json.refundedBy || json.refunded_by_name || null,
      // Ethiopian calendar fields
      saleDateEthiopian: json.saleDateEthiopian || json.sale_date_ethiopian || null,
      saleDateEthiopianFormatted: json.saleDateEthiopianFormatted || json.sale_date_ethiopian_formatted || null,
      refundDateEthiopian: json.refundDateEthiopian || json.refunded_at_ethiopian || null,
      refundDateEthiopianFormatted: json.refundDateEthiopianFormatted || json.refunded_at_ethiopian_formatted || null,
    });
  }

  toJson() {
    return {
      id: this.id,
      productId: this.productId,
      productName: this.productName,
      quantity: this.quantity,
      unitPrice: this.unitPrice,
      totalPrice: this.totalPrice,
      costPrice: this.costPrice,
      customerName: this.customerName,
      customerContact: this.customerContact,
      soldBy: this.soldBy,
      saleDate: this.saleDate.toISOString(),
      createdAt: this.createdAt.toISOString(),
      isRefunded: this.isRefunded,
      refundDate: this.refundDate ? this.refundDate.toISOString() : null,
      refundReason: this.refundReason,
      refundQuantity: this.refundQuantity,
      refundedBy: this.refundedBy,
      saleDateEthiopian: this.saleDateEthiopian,
      saleDateEthiopianFormatted: this.saleDateEthiopianFormatted,
      refundDateEthiopian: this.refundDateEthiopian,
      refundDateEthiopianFormatted: this.refundDateEthiopianFormatted,
    };
  }

  copyWith({
    id = this.id,
    productId = this.productId,
    productName = this.productName,
    quantity = this.quantity,
    unitPrice = this.unitPrice,
    totalPrice = this.totalPrice,
    costPrice = this.costPrice,
    customerName = this.customerName,
    customerContact = this.customerContact,
    soldBy = this.soldBy,
    saleDate = this.saleDate,
    createdAt = this.createdAt,
    refundDate = this.refundDate,
      refundReason = this.refundReason,
      refundQuantity = this.refundQuantity,
      refundedBy = this.refundedBy,
      saleDateEthiopian = this.saleDateEthiopian,
      saleDateEthiopianFormatted = this.saleDateEthiopianFormatted,
      refundDateEthiopian = this.refundDateEthiopian,
      refundDateEthiopianFormatted = this.refundDateEthiopianFormatted,
  }) {
    return new Sale({
      id,
      productId,
      productName,
      quantity,
      unitPrice,
      totalPrice,
      costPrice,
      customerName,
      customerContact,
      soldBy,
      saleDate,
      createdAt,
      refundDate,
      refundReason,
      refundQuantity,
      refundedBy,
      saleDateEthiopian,
      saleDateEthiopianFormatted,
      refundDateEthiopian,
      refundDateEthiopianFormatted,
    });
  }
}

