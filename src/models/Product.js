export class Product {
  constructor({
    id,
    name,
    category,
    description,
    sku,
    unit,
    price,
    imageUrl = null,
    createdAt,
    updatedAt,
  }) {
    this.id = id;
    this.name = name;
    this.category = category;
    this.description = description;
    this.sku = sku;
    this.unit = unit;
    this.price = price;
    this.imageUrl = imageUrl;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
  }

  static fromJson(json) {
    return new Product({
      id: json.id || json._id,
      name: json.name,
      category: json.category,
      description: json.description,
      sku: json.sku,
      unit: json.unit,
      price: typeof json.price === 'number' ? json.price : parseFloat(json.price),
      imageUrl: json.image_url || json.imageUrl || null,
      createdAt: json.created_at ? new Date(json.created_at) : new Date(json.createdAt),
      updatedAt: json.updated_at ? new Date(json.updated_at) : new Date(json.updatedAt),
    });
  }

  toJson() {
    return {
      id: this.id,
      name: this.name,
      category: this.category,
      description: this.description,
      sku: this.sku,
      unit: this.unit,
      price: this.price,
      image_url: this.imageUrl,
      created_at: this.createdAt.toISOString(),
      updated_at: this.updatedAt.toISOString(),
    };
  }

  copyWith({
    id = this.id,
    name = this.name,
    category = this.category,
    description = this.description,
    sku = this.sku,
    unit = this.unit,
    price = this.price,
    imageUrl = this.imageUrl,
    createdAt = this.createdAt,
    updatedAt = this.updatedAt,
  }) {
    return new Product({
      id,
      name,
      category,
      description,
      sku,
      unit,
      price,
      imageUrl,
      createdAt,
      updatedAt,
    });
  }
}

