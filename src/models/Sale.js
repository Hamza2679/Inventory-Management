export class Sale {
  constructor({
    id,
    productId,
    productName,
    quantity,
    unitPrice,
    totalPrice,
    customerName,
    customerContact,
    soldBy,
    saleDate,
    createdAt,
  }) {
    this.id = id;
    this.productId = productId;
    this.productName = productName;
    this.quantity = quantity;
    this.unitPrice = unitPrice;
    this.totalPrice = totalPrice;
    this.customerName = customerName;
    this.customerContact = customerContact;
    this.soldBy = soldBy;
    this.saleDate = saleDate;
    this.createdAt = createdAt;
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
      customerName: json.customerName || json.customer_name,
      customerContact: json.customerContact || json.customer_contact,
      soldBy: json.soldBy || json.sold_by,
      saleDate: json.saleDate ? new Date(json.saleDate) : new Date(json.sale_date),
      createdAt: json.createdAt ? new Date(json.createdAt) : new Date(json.created_at),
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
      customerName: this.customerName,
      customerContact: this.customerContact,
      soldBy: this.soldBy,
      saleDate: this.saleDate.toISOString(),
      createdAt: this.createdAt.toISOString(),
    };
  }

  copyWith({
    id = this.id,
    productId = this.productId,
    productName = this.productName,
    quantity = this.quantity,
    unitPrice = this.unitPrice,
    totalPrice = this.totalPrice,
    customerName = this.customerName,
    customerContact = this.customerContact,
    soldBy = this.soldBy,
    saleDate = this.saleDate,
    createdAt = this.createdAt,
  }) {
    return new Sale({
      id,
      productId,
      productName,
      quantity,
      unitPrice,
      totalPrice,
      customerName,
      customerContact,
      soldBy,
      saleDate,
      createdAt,
    });
  }
}

