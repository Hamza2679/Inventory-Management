export const UserRole = {
  OWNER: 'owner',
  ADMIN: 'admin',
  EMPLOYEE: 'employee',
};

export class User {
  constructor({
    id,
    email,
    name,
    role,
    business_id,
    employee_id = null,
    department = null,
    position = null,
    phone = null,
    avatar = null,
    createdAt,
    updatedAt,
  }) {
    this.id = id;
    this.email = email;
    this.name = name;
    this.role = role;
    this.business_id = business_id;
    this.employee_id = employee_id;
    this.department = department;
    this.position = position;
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
      role: json.role || UserRole.EMPLOYEE,
      business_id: json.business_id || json.businessId,
      employee_id: json.employee_id || json.employeeId || null,
      department: json.department || null,
      position: json.position || null,
      phone: json.phone || null,
      avatar: json.avatar || null,
      createdAt: json.created_at ? new Date(json.created_at) : (json.createdAt ? new Date(json.createdAt) : new Date()),
      updatedAt: json.updated_at ? new Date(json.updated_at) : (json.updatedAt ? new Date(json.updatedAt) : new Date()),
    });
  }

  toJson() {
    return {
      id: this.id,
      email: this.email,
      name: this.name,
      role: this.role,
      business_id: this.business_id,
      employee_id: this.employee_id,
      department: this.department,
      position: this.position,
      phone: this.phone,
      avatar: this.avatar,
      created_at: this.createdAt?.toISOString(),
      updated_at: this.updatedAt?.toISOString(),
    };
  }

  get isAdmin() {
    return this.role === UserRole.ADMIN || this.role === UserRole.OWNER;
  }

  get isOwner() {
    return this.role === UserRole.OWNER;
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

