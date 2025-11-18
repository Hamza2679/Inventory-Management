export const UserRole = {
  ADMIN: 'admin',
  STAFF: 'staff',
};

export class User {
  constructor({
    id,
    email,
    name,
    role,
    phone = null,
    avatar = null,
    createdAt,
    updatedAt,
  }) {
    this.id = id;
    this.email = email;
    this.name = name;
    this.role = role;
    this.phone = phone;
    this.avatar = avatar;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
  }

  static fromJson(json) {
    return new User({
      id: json.id?.toString() || json._id?.toString(),
      email: json.email,
      name: json.name,
      role: json.role || UserRole.STAFF,
      phone: json.phone || null,
      avatar: json.avatar || null,
      createdAt: json.createdAt ? new Date(json.createdAt) : new Date(),
      updatedAt: json.updatedAt ? new Date(json.updatedAt) : new Date(),
    });
  }

  toJson() {
    return {
      id: this.id,
      email: this.email,
      name: this.name,
      role: this.role,
      phone: this.phone,
      avatar: this.avatar,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }

  get isAdmin() {
    return this.role === UserRole.ADMIN;
  }

  copyWith({
    id = this.id,
    email = this.email,
    name = this.name,
    role = this.role,
    phone = this.phone,
    avatar = this.avatar,
    createdAt = this.createdAt,
    updatedAt = this.updatedAt,
  }) {
    return new User({
      id,
      email,
      name,
      role,
      phone,
      avatar,
      createdAt,
      updatedAt,
    });
  }
}

