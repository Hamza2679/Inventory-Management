export class Supplier {
  constructor({
    id,
    name,
    email,
    phone,
    address,
    website = null,
    contactPerson = null,
    createdAt,
    updatedAt,
  }) {
    this.id = id;
    this.name = name;
    this.email = email;
    this.phone = phone;
    this.address = address;
    this.website = website;
    this.contactPerson = contactPerson;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
  }

  static fromJson(json) {
    return new Supplier({
      id: json.id || json._id,
      name: json.name,
      email: json.email,
      phone: json.phone,
      address: json.address,
      website: json.website || null,
      contactPerson: json.contactPerson || json.contact_person || null,
      createdAt: json.createdAt ? new Date(json.createdAt) : new Date(json.created_at),
      updatedAt: json.updatedAt ? new Date(json.updatedAt) : new Date(json.updated_at),
    });
  }

  toJson() {
    return {
      id: this.id,
      name: this.name,
      email: this.email,
      phone: this.phone,
      address: this.address,
      website: this.website,
      contactPerson: this.contactPerson,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }

  copyWith({
    id = this.id,
    name = this.name,
    email = this.email,
    phone = this.phone,
    address = this.address,
    website = this.website,
    contactPerson = this.contactPerson,
    createdAt = this.createdAt,
    updatedAt = this.updatedAt,
  }) {
    return new Supplier({
      id,
      name,
      email,
      phone,
      address,
      website,
      contactPerson,
      createdAt,
      updatedAt,
    });
  }
}

