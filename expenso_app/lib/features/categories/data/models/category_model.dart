class CategoryModel {
  final int id;
  final String name;
  final String icon;
  final String color;
  final bool isActive;
  final int? createdBy;
  final String? createdAt;

  const CategoryModel({
    required this.id,
    required this.name,
    required this.icon,
    required this.color,
    required this.isActive,
    this.createdBy,
    this.createdAt,
  });

  factory CategoryModel.fromJson(Map<String, dynamic> json) => CategoryModel(
        id:        json['id'] as int,
        name:      json['name'] as String,
        icon:      json['icon'] as String? ?? 'category',
        color:     json['color'] as String? ?? '#607D8B',
        isActive:  json['is_active'] as bool? ?? true,
        createdBy: json['created_by'] as int?,
        createdAt: json['created_at'] as String?,
      );
}
